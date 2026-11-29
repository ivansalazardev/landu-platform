#!/usr/bin/env bash
set -euo pipefail

# Creates (or updates idempotently) the GitHub Project V2 board
# "Landu Platform — Multi-Agent Board" as specified in
# docs/06_github_project_backlog_multi_modelo.md, links it to the repository,
# configures all 6 custom fields, and populates all T-01..T-19 issues.
#
# Prerequisites:
#   - gh CLI authenticated with the `project` scope:
#       gh auth refresh -s project
#   - jq installed
#
# Usage:
#   ./scripts/bootstrap_github_project.sh [OWNER] [REPO_NAME] [PROJECT_TITLE]
#   ./scripts/bootstrap_github_project.sh ivansalazardev landu-platform

OWNER="${1:-ivansalazardev}"
REPO_NAME="${2:-landu-platform}"
REPO="${OWNER}/${REPO_NAME}"
PROJECT_TITLE="${3:-Landu Platform — Multi-Agent Board}"

command -v gh >/dev/null 2>&1 || { echo "Error: 'gh' CLI is required (https://cli.github.com)." >&2; exit 1; }
command -v jq >/dev/null 2>&1 || { echo "Error: 'jq' is required." >&2; exit 1; }

echo "==> Verifying GitHub CLI authentication and 'project' scope..."
if ! EXISTING_PROJECTS_JSON="$(gh project list --owner "$OWNER" --limit 50 --format json 2>&1)"; then
  echo "Error: Unable to access GitHub Projects V2 for owner '${OWNER}'." >&2
  echo "Details: ${EXISTING_PROJECTS_JSON}" >&2
  echo "" >&2
  echo "Run the following command once to grant the 'project' scope, then re-run this script:" >&2
  echo "  gh auth refresh -s project" >&2
  exit 1
fi

PROJECT_NUMBER="$(echo "$EXISTING_PROJECTS_JSON" | jq -r --arg title "$PROJECT_TITLE" '.projects[] | select(.title == $title) | .number' | head -n1)"

if [[ -z "$PROJECT_NUMBER" ]]; then
  echo "==> Creating GitHub Project '${PROJECT_TITLE}' for '${OWNER}'..."
  CREATED_JSON="$(gh project create --owner "$OWNER" --title "$PROJECT_TITLE" --format json)"
  PROJECT_NUMBER="$(echo "$CREATED_JSON" | jq -r '.number')"
else
  echo "==> Reusing existing GitHub Project #${PROJECT_NUMBER}: '${PROJECT_TITLE}'"
fi

PROJECT_META_JSON="$(gh project view "$PROJECT_NUMBER" --owner "$OWNER" --format json)"
PROJECT_ID="$(echo "$PROJECT_META_JSON" | jq -r '.id')"
PROJECT_URL="$(echo "$PROJECT_META_JSON" | jq -r '.url')"

echo "==> Linking Project #${PROJECT_NUMBER} to repository ${REPO}..."
gh project link "$PROJECT_NUMBER" --owner "$OWNER" --repo "$REPO" >/dev/null 2>&1 || true

echo "==> Configuring Status column options (Blocked, Ready, In Progress, In Review, Done)..."
FIELDS_JSON="$(gh project field-list "$PROJECT_NUMBER" --owner "$OWNER" --limit 50 --format json)"
STATUS_FIELD_ID="$(echo "$FIELDS_JSON" | jq -r '.fields[] | select(.name == "Status") | .id')"

HAS_ALL_STATUS_OPTIONS="$(echo "$FIELDS_JSON" | jq -r '
  [.fields[] | select(.name == "Status") | .options[]?.name] as $opts |
  (["Blocked", "Ready", "In Progress", "In Review", "Done"] | all(. as $req | $opts | index($req) != null))
')"

if [[ "$HAS_ALL_STATUS_OPTIONS" != "true" ]]; then
  gh api graphql \
    -f fieldId="$STATUS_FIELD_ID" \
    -f query='
      mutation($fieldId: ID!) {
        updateProjectV2Field(input: {
          fieldId: $fieldId,
          singleSelectOptions: [
            { name: "Blocked",     color: RED,    description: "Waiting on upstream dependencies (Blocked by)" },
            { name: "Ready",       color: GREEN,  description: "Unblocked — Ready for an AI model/agent to claim" },
            { name: "In Progress", color: BLUE,   description: "Actively being implemented on a feature branch" },
            { name: "In Review",   color: PURPLE, description: "PR opened and awaiting CI / review" },
            { name: "Done",        color: GRAY,   description: "Merged to main and issue closed" }
          ]
        }) {
          projectV2Field {
            ... on ProjectV2SingleSelectField { id name }
          }
        }
      }' >/dev/null
fi

ensure_single_select_field() {
  local field_name="$1"
  local options_csv="$2"
  local exists
  exists="$(echo "$FIELDS_JSON" | jq -r --arg name "$field_name" '.fields[] | select(.name == $name) | .id')"
  if [[ -z "$exists" ]]; then
    echo "    + Creating SINGLE_SELECT field: ${field_name}"
    gh project field-create "$PROJECT_NUMBER" \
      --owner "$OWNER" \
      --name "$field_name" \
      --data-type "SINGLE_SELECT" \
      --single-select-options "$options_csv" >/dev/null
  else
    echo "    = Field already exists: ${field_name}"
  fi
}

ensure_text_field() {
  local field_name="$1"
  local exists
  exists="$(echo "$FIELDS_JSON" | jq -r --arg name "$field_name" '.fields[] | select(.name == $name) | .id')"
  if [[ -z "$exists" ]]; then
    echo "    + Creating TEXT field: ${field_name}"
    gh project field-create "$PROJECT_NUMBER" \
      --owner "$OWNER" \
      --name "$field_name" \
      --data-type "TEXT" >/dev/null
  else
    echo "    = Field already exists: ${field_name}"
  fi
}

echo "==> Ensuring custom fields exist..."
ensure_single_select_field "Wave" \
  "Wave 0: Foundation,Wave 1: Core Vertical,Wave 2: Matching & Top 3,Wave 3: Escrow & Legal,Wave 4: Portals,Wave 5: Scale & QA"
ensure_single_select_field "Track (Dominio)" \
  "infra-core,api-identity,api-briefing,api-supply,api-scoring,api-ledger,api-workflows,web-ui,qa-security"
ensure_single_select_field "Model Tier" \
  "Reasoning / Architect,Full-Stack Coding,Frontend / UI,QA / Audit"
ensure_single_select_field "Effort" \
  "S (2–4h),M (1d),L (2–3d)"
ensure_text_field "Depends On"

# Reload fields with final IDs and single-select option IDs
FIELDS_JSON="$(gh project field-list "$PROJECT_NUMBER" --owner "$OWNER" --limit 50 --format json)"

field_id() {
  echo "$FIELDS_JSON" | jq -r --arg name "$1" '.fields[] | select(.name == $name) | .id'
}

option_id() {
  echo "$FIELDS_JSON" | jq -r --arg fname "$1" --arg oname "$2" \
    '.fields[] | select(.name == $fname) | .options[] | select(.name == $oname) | .id'
}

STATUS_FID="$(field_id "Status")"
WAVE_FID="$(field_id "Wave")"
TRACK_FID="$(field_id "Track (Dominio)")"
MODEL_FID="$(field_id "Model Tier")"
EFFORT_FID="$(field_id "Effort")"
DEPENDS_FID="$(field_id "Depends On")"

map_wave_option() {
  case "$1" in
    wave:0-foundation) echo "Wave 0: Foundation" ;;
    wave:1-core)       echo "Wave 1: Core Vertical" ;;
    wave:2-top3)       echo "Wave 2: Matching & Top 3" ;;
    wave:3-escrow)     echo "Wave 3: Escrow & Legal" ;;
    wave:4-portals)    echo "Wave 4: Portals" ;;
    wave:5-scale)      echo "Wave 5: Scale & QA" ;;
    *) echo "" ;;
  esac
}

map_model_option() {
  case "$1" in
    model:reasoning-architect) echo "Reasoning / Architect" ;;
    model:fullstack-coding)    echo "Full-Stack Coding" ;;
    model:frontend-ui)         echo "Frontend / UI" ;;
    model:qa-audit)            echo "QA / Audit" ;;
    *) echo "" ;;
  esac
}

map_effort_option() {
  case "$1" in
    effort:S) echo "S (2–4h)" ;;
    effort:M) echo "M (1d)" ;;
    effort:L) echo "L (2–3d)" ;;
    *) echo "" ;;
  esac
}

map_depends_on() {
  case "$1" in
    1)  echo "Ninguna" ;;
    2)  echo "T-01 (#1)" ;;
    3)  echo "T-01 (#1)" ;;
    4)  echo "T-02, T-03 (#2, #3)" ;;
    5)  echo "T-02, T-03 (#2, #3)" ;;
    6)  echo "T-02, T-03 (#2, #3)" ;;
    7)  echo "T-01, T-03 (#1, #3)" ;;
    8)  echo "T-04, T-05, T-06 (#4, #5, #6)" ;;
    9)  echo "T-03, T-08 (#3, #8)" ;;
    10) echo "T-05, T-07 (#5, #7)" ;;
    11) echo "T-02, T-04, T-08 (#2, #4, #8)" ;;
    12) echo "T-08, T-11 (#8, #11)" ;;
    13) echo "T-09, T-11 (#9, #11)" ;;
    14) echo "T-09, T-10, T-11, T-13 (#9, #10, #11, #13)" ;;
    15) echo "T-06, T-07, T-08, T-11 (#6, #7, #8, #11)" ;;
    16) echo "T-09, T-11, T-12 (#9, #11, #12)" ;;
    17) echo "T-11 (#11)" ;;
    18) echo "T-07, T-09, T-11 (#7, #9, #11)" ;;
    19) echo "T-14, T-15, T-16 (#14, #15, #16)" ;;
    *)  echo "" ;;
  esac
}

set_single_select() {
  local item_id="$1"
  local fid="$2"
  local fname="$3"
  local value="$4"
  [[ -z "$value" ]] && return 0
  local oid
  oid="$(option_id "$fname" "$value")"
  if [[ -n "$oid" ]]; then
    gh project item-edit \
      --id "$item_id" \
      --project-id "$PROJECT_ID" \
      --field-id "$fid" \
      --single-select-option-id "$oid" >/dev/null
  fi
}

echo "==> Adding repository issues to Project #${PROJECT_NUMBER} and populating fields..."
ISSUES_JSON="$(gh issue list -R "$REPO" --state all --limit 100 --json number,title,state,url,labels)"

echo "$ISSUES_JSON" | jq -c 'sort_by(.number)[]' | while IFS= read -r issue; do
  num="$(echo "$issue" | jq -r '.number')"
  title="$(echo "$issue" | jq -r '.title')"
  state="$(echo "$issue" | jq -r '.state')"
  url="$(echo "$issue" | jq -r '.url')"

  wave_label="$(echo "$issue" | jq -r '[.labels[].name | select(startswith("wave:"))][0] // ""')"
  status_label="$(echo "$issue" | jq -r '[.labels[].name | select(startswith("status:"))][0] // ""')"
  track_label="$(echo "$issue" | jq -r '[.labels[].name | select(startswith("track:"))][0] // ""')"
  model_label="$(echo "$issue" | jq -r '[.labels[].name | select(startswith("model:"))][0] // ""')"
  effort_label="$(echo "$issue" | jq -r '[.labels[].name | select(startswith("effort:"))][0] // ""')"

  if [[ "$state" == "CLOSED" ]]; then
    status_opt="Done"
  elif [[ "$status_label" == "status:ready" ]]; then
    status_opt="Ready"
  else
    status_opt="Blocked"
  fi

  wave_opt="$(map_wave_option "$wave_label")"
  track_opt="${track_label#track:}"
  model_opt="$(map_model_option "$model_label")"
  effort_opt="$(map_effort_option "$effort_label")"
  depends_val="$(map_depends_on "$num")"

  item_id="$(gh project item-add "$PROJECT_NUMBER" --owner "$OWNER" --url "$url" --format json | jq -r '.id')"

  set_single_select "$item_id" "$STATUS_FID" "Status" "$status_opt"
  set_single_select "$item_id" "$WAVE_FID" "Wave" "$wave_opt"
  set_single_select "$item_id" "$TRACK_FID" "Track (Dominio)" "$track_opt"
  set_single_select "$item_id" "$MODEL_FID" "Model Tier" "$model_opt"
  set_single_select "$item_id" "$EFFORT_FID" "Effort" "$effort_opt"

  if [[ -n "$depends_val" ]]; then
    gh project item-edit \
      --id "$item_id" \
      --project-id "$PROJECT_ID" \
      --field-id "$DEPENDS_FID" \
      --text "$depends_val" >/dev/null
  fi

  printf "  [OK] #%-2s %-10s | %-24s | %s\n" "$num" "$status_opt" "$wave_opt" "$title"
done

echo ""
echo "==> Done! GitHub Project ready:"
echo "    ${PROJECT_URL}"
echo ""
echo "Tip: In the GitHub Project UI, switch the default view layout to 'Board' grouped by 'Status' (and optionally create a second 'Table' view grouped by 'Wave')."
