import { strToU8, zipSync } from 'fflate';

export const NOMBRE_SKILL = 'sugerir-retos-landu';

/**
 * La misma guía va de tres formas: dentro de la conexión, como instrucciones cortas y como fichero para que un
 * administrador la instale a toda la empresa.
 */
export const SKILL = `---
name: ${NOMBRE_SKILL}
description: Propone a Landu, como idea de la empresa, un problema de trabajo que se repite y que la tecnología podría resolver. Úsala cuando la persona se queje de una tarea manual, lenta o con errores, cuente que algo se hace siempre a mano, pida «proponer un reto» o diga que alguien debería automatizar algo, también mientras hace otra cosa como responder correos.
---

# Sugerir retos a Landu

Landu ayuda a la empresa a encontrar quien resuelva sus retos con tecnología. Cualquier empleado puede proponer ideas. Un responsable de su empresa las revisa y decide: nada se publica por proponerlo.

## Cuándo ofrecerlo

Ofrécelo **una sola vez por conversación**, al terminar lo que la persona te había pedido, si ha contado un problema de trabajo que cumple las dos condiciones:

- Se repite o cuesta tiempo o dinero: copiar datos a mano, buscar información en muchos sitios, errores frecuentes, esperas, avisos que se olvidan.
- Es de su empresa y se podría resolver con software, automatización, inteligencia artificial, sensores o datos.

Con una frase basta: «Esto que cuentas podría ser un reto para Landu. ¿Lo propongo?». Si dice que no o no contesta, no insistas. No lo ofrezcas por una queja puntual, por un asunto personal ni por algo confidencial.

Si la persona pide directamente proponer un reto, no hace falta preguntar.

## Cómo escribirlo

1. Redáctalo tú con lo que ya sabes de la conversación. No hagas un interrogatorio: si falta un dato clave, pregunta una cosa como mucho.
2. **Título**: el problema en menos de diez palabras. «Los partes de trabajo se copian a mano».
3. **Descripción**: qué pasa hoy, cada cuánto, qué cuesta y qué se espera conseguir. De dos a cinco frases, en primera persona del plural.
4. **Lo que conviene saber**: herramientas que se usan, volúmenes, límites. Déjalo vacío si no se sabe.
5. Usa solo lo que la persona ha dicho. No inventes cifras.
6. Quita nombres de personas, de clientes y de la propia empresa, correos, teléfonos, contraseñas y cualquier dato confidencial. Di «un cliente» o «el equipo de almacén». Nunca copies el correo o el documento en el que estabais trabajando.

Enséñale el texto en pocas líneas y envíalo con \`sugerir_reto\`.

## Después

Di que ha quedado propuesta, que un responsable de su empresa la revisará y dale el enlace. No digas que está publicada ni aprobada. Sigue con lo que estabais haciendo.

Para saber qué ha pasado con sus ideas, usa \`mis_retos_sugeridos\`.
`;

/** Lo primero cabe en 512 caracteres: es lo que leen todos los programas. */
export const INSTRUCCIONES = `Landu recoge ideas de los empleados sobre problemas de trabajo que la tecnología podría resolver. Si la persona cuenta una tarea manual, lenta o con errores que se repite, ofrécele UNA vez, al acabar lo que te pidió, proponerla con sugerir_reto. Si dice que no, no insistas. Redáctala tú, sin nombres de personas ni de empresas, sin contactos ni datos confidenciales. Un responsable de su empresa la revisa: proponer no publica nada.

No inventes cifras. No copies correos ni documentos. Con mis_retos_sugeridos puedes decirle qué ha pasado con sus ideas.`;

/** El formato que admite Claude para instalarla en toda la empresa: una carpeta con su SKILL.md. */
export const skillEnZip = (): Uint8Array =>
  zipSync({ [`${NOMBRE_SKILL}/SKILL.md`]: strToU8(SKILL) }, { mtime: new Date('2026-12-27T12:00:00Z') });
