/**
 * Validación de montos cobrados contra el total del pedido.
 *
 * Regla de negocio: todo lo que se cobra por sobre el total se registra como
 * propina dentro de pagos_turno (ver docs/estado-actual.md). Sin tope, un error
 * de digitación (ej. $115.000 en un pedido de $11.500) entra a caja como venta.
 * Estas reglas piden una confirmación explícita cuando el monto es inusual.
 *
 * Solo frontend: es una barrera contra errores de digitación, no un control de
 * seguridad. La validación definitiva va en la base de datos (etapa 2).
 */

/** Propina desde la cual se pide confirmación, en CLP. */
export const PROPINA_CONFIRMACION_MIN = 5000;
/** Propina mayor a esta fracción del total también pide confirmación. */
export const PROPINA_CONFIRMACION_FRACCION = 0.5;
/** Cobro menor a esta fracción del total pide confirmación. */
export const PAGO_BAJO_FRACCION = 0.5;

export type MotivoConfirmacion = "propina_alta" | "pago_bajo";

export interface EvaluacionPago {
  total: number;
  recibido: number;
  /** recibido - total (positivo = propina, negativo = faltante). */
  diferencia: number;
  propina: number;
  faltante: number;
  requiereConfirmacion: boolean;
  motivo: MotivoConfirmacion | null;
}

const entero = (n: number) => (Number.isFinite(n) ? Math.round(n) : 0);

export function evaluarPago(totalPedido: number, montoRecibido: number): EvaluacionPago {
  const total = Math.max(0, entero(totalPedido));
  const recibido = Math.max(0, entero(montoRecibido));
  const diferencia = recibido - total;
  const propina = Math.max(0, diferencia);
  const faltante = Math.max(0, -diferencia);

  let motivo: MotivoConfirmacion | null = null;
  if (total > 0 && recibido > 0) {
    if (propina > PROPINA_CONFIRMACION_MIN || propina > total * PROPINA_CONFIRMACION_FRACCION) {
      motivo = "propina_alta";
    } else if (recibido < total * PAGO_BAJO_FRACCION) {
      motivo = "pago_bajo";
    }
  }

  return {
    total,
    recibido,
    diferencia,
    propina,
    faltante,
    requiereConfirmacion: motivo !== null,
    motivo,
  };
}

/** Lee un monto escrito a mano ("$115.000", "115000", "115 000") como entero. */
export function parseMontoEscrito(texto: string): number | null {
  const digitos = texto.replace(/\D/g, "");
  if (!digitos) return null;
  const valor = Number.parseInt(digitos, 10);
  return Number.isSafeInteger(valor) ? valor : null;
}

/** True si lo que se escribió para confirmar coincide exactamente con lo recibido. */
export function montoConfirmadoCoincide(texto: string, recibido: number): boolean {
  const valor = parseMontoEscrito(texto);
  return valor !== null && valor === entero(recibido);
}
