import { describe, expect, it } from "vitest";
import {
  evaluarPago,
  montoConfirmadoCoincide,
  parseMontoEscrito,
  PROPINA_CONFIRMACION_MIN,
} from "@/lib/validacionPago";

describe("evaluarPago", () => {
  it("no pide confirmación con pago exacto", () => {
    const ev = evaluarPago(11500, 11500);
    expect(ev).toMatchObject({ diferencia: 0, propina: 0, faltante: 0, requiereConfirmacion: false, motivo: null });
  });

  it("acepta propinas normales sin fricción", () => {
    expect(evaluarPago(11500, 13000).requiereConfirmacion).toBe(false);
    expect(evaluarPago(20000, 20000 + PROPINA_CONFIRMACION_MIN).requiereConfirmacion).toBe(false);
  });

  it("pide confirmación ante un cero de más (casos reales)", () => {
    const ev = evaluarPago(11500, 115000);
    expect(ev.propina).toBe(103500);
    expect(ev).toMatchObject({ requiereConfirmacion: true, motivo: "propina_alta" });
    expect(evaluarPago(14000, 200000).motivo).toBe("propina_alta");
    expect(evaluarPago(7000, 70000).motivo).toBe("propina_alta");
  });

  it("pide confirmación cuando la propina supera el mínimo en CLP", () => {
    expect(evaluarPago(30000, 30000 + PROPINA_CONFIRMACION_MIN + 1).motivo).toBe("propina_alta");
  });

  it("pide confirmación cuando la propina supera la mitad del total, aunque sea chica", () => {
    expect(evaluarPago(4000, 6500).motivo).toBe("propina_alta");
    expect(evaluarPago(4000, 6000).requiereConfirmacion).toBe(false);
  });

  it("pide confirmación ante un cobro menor a la mitad del total", () => {
    const ev = evaluarPago(22000, 1);
    expect(ev).toMatchObject({ faltante: 21999, requiereConfirmacion: true, motivo: "pago_bajo" });
    expect(evaluarPago(22000, 11000).requiereConfirmacion).toBe(false);
  });

  it("no evalúa pedidos sin monto o sin cobro", () => {
    expect(evaluarPago(0, 5000).requiereConfirmacion).toBe(false);
    expect(evaluarPago(10000, 0).requiereConfirmacion).toBe(false);
  });

  it("tolera entradas inválidas sin romper", () => {
    expect(evaluarPago(Number.NaN, 1000)).toMatchObject({ total: 0, recibido: 1000, requiereConfirmacion: false });
    expect(evaluarPago(10000, -500)).toMatchObject({ recibido: 0, requiereConfirmacion: false });
  });
});

describe("confirmación escrita del monto", () => {
  it("lee montos con formato chileno", () => {
    expect(parseMontoEscrito("$115.000")).toBe(115000);
    expect(parseMontoEscrito("115 000")).toBe(115000);
    expect(parseMontoEscrito("")).toBeNull();
    expect(parseMontoEscrito("abc")).toBeNull();
  });

  it("exige coincidencia exacta con lo recibido", () => {
    expect(montoConfirmadoCoincide("115.000", 115000)).toBe(true);
    expect(montoConfirmadoCoincide("11.500", 115000)).toBe(false);
    expect(montoConfirmadoCoincide("", 115000)).toBe(false);
  });
});
