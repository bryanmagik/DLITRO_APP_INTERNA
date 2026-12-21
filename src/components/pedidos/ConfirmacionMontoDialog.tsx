import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { montoConfirmadoCoincide, type EvaluacionPago } from "@/lib/validacionPago";

const fmtCLP = (n: number) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);

interface Props {
  open: boolean;
  evaluacion: EvaluacionPago | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Pide reescribir el monto recibido cuando el cobro es inusual (propina alta o
 * pago muy bajo). Frena errores de digitación como un cero de más.
 */
export function ConfirmacionMontoDialog({ open, evaluacion, onConfirm, onCancel }: Props) {
  const [texto, setTexto] = useState("");

  useEffect(() => {
    if (open) setTexto("");
  }, [open, evaluacion?.recibido]);

  if (!evaluacion) return null;
  const esPropina = evaluacion.motivo === "propina_alta";
  const coincide = montoConfirmadoCoincide(texto, evaluacion.recibido);

  return (
    <AlertDialog open={open} onOpenChange={(v) => { if (!v) onCancel(); }}>
      <AlertDialogContent className="bg-card border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            {esPropina ? "Propina inusual: revisa el monto" : "Cobro muy bajo: revisa el monto"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {esPropina
              ? "Lo cobrado supera bastante el total del pedido. Si fue un error de digitación, cancela y corrige el monto."
              : "Lo cobrado es menos de la mitad del total del pedido. Si fue un error de digitación, cancela y corrige el monto."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="rounded-md border border-border bg-background p-3 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Venta (total del pedido)</span><span className="font-mono">{fmtCLP(evaluacion.total)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Monto cobrado</span><span className="font-mono font-semibold">{fmtCLP(evaluacion.recibido)}</span></div>
          <div className="border-t border-border pt-1 flex justify-between font-semibold text-destructive text-base">
            <span>{esPropina ? "Propina" : "Falta"}</span>
            <span className="font-mono">{fmtCLP(esPropina ? evaluacion.propina : evaluacion.faltante)}</span>
          </div>
        </div>

        <div className="space-y-1">
          <Label htmlFor="confirmacion-monto" className="text-xs">
            Para confirmar, escribe el monto cobrado ({fmtCLP(evaluacion.recibido)})
          </Label>
          <Input
            id="confirmacion-monto"
            inputMode="numeric"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Monto cobrado"
            className="bg-background font-mono"
            autoFocus
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Corregir monto</AlertDialogCancel>
          <Button variant="destructive" disabled={!coincide} onClick={onConfirm}>
            Confirmar {fmtCLP(evaluacion.recibido)}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
