import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConfirmacionMontoDialog } from "@/components/pedidos/ConfirmacionMontoDialog";
import { evaluarPago } from "@/lib/validacionPago";

describe("ConfirmacionMontoDialog", () => {
  it("muestra venta, cobro y propina, y solo confirma al reescribir el monto exacto", () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmacionMontoDialog
        open
        evaluacion={evaluarPago(11500, 115000)}
        onConfirm={onConfirm}
        onCancel={() => {}}
      />,
    );

    expect(screen.getByText("Propina inusual: revisa el monto")).toBeInTheDocument();
    expect(screen.getByText("Propina")).toBeInTheDocument();

    const boton = screen.getByRole("button", { name: /Confirmar/ });
    expect(boton).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/escribe el monto cobrado/i), { target: { value: "11500" } });
    expect(boton).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/escribe el monto cobrado/i), { target: { value: "115.000" } });
    expect(boton).toBeEnabled();
    fireEvent.click(boton);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("explica el caso de cobro muy bajo", () => {
    render(
      <ConfirmacionMontoDialog open evaluacion={evaluarPago(22000, 1)} onConfirm={() => {}} onCancel={() => {}} />,
    );
    expect(screen.getByText("Cobro muy bajo: revisa el monto")).toBeInTheDocument();
    expect(screen.getByText("Falta")).toBeInTheDocument();
  });

  it("no renderiza nada sin evaluación", () => {
    const { container } = render(
      <ConfirmacionMontoDialog open evaluacion={null} onConfirm={() => {}} onCancel={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
