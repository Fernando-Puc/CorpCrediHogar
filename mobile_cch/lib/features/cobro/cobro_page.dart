import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../app/theme/app_colors.dart';
import '../../core/formatters/dinero.dart';
import '../../core/impresion/impresora_service.dart';
import '../../core/impresion/ticket_cobro.dart';
import '../../data/models/cobro.dart';
import '../../data/repositories/cobro_repository.dart';
import '../impresora/selector_impresora.dart';
import 'cobro_args.dart';

class CobroPage extends StatefulWidget {
  const CobroPage({super.key, required this.args, required this.repositorio});

  final CobroArgs args;
  final CobroRepository repositorio;

  @override
  State<CobroPage> createState() => _CobroPageState();
}

class _CobroPageState extends State<CobroPage> {
  bool _guardando = false;
  final _impresora = ImpresoraService();
  Cobro? _cobroGuardado;

  Future<void> _confirmar() async {
    setState(() => _guardando = true);

    final args = widget.args;
    _cobroGuardado = await widget.repositorio.registrar(
      clienteId: args.cliente.id,
      pagareIds: args.pagares.map((p) => p.id).toList(),
      total: args.total,
      formaPago: 'Efectivo',
    );

    if (!mounted) return;
    await _imprimirComprobante();
  }

  Future<void> _imprimirComprobante() async {
    final cobro = _cobroGuardado!;
    final folio = 'LOC-${cobro.id.substring(cobro.id.length - 6)}';

    try {
      final bytes = await construirTicketCobro(
        args: widget.args,
        folio: folio,
        fecha: cobro.creadoEn,
      );
      await _impresora.imprimir(bytes);
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Cobro guardado e impreso')),
      );
      while (context.canPop()) {
        context.pop();
      }
    } catch (e) {
      await _avisarFalloImpresion(e);
    }
  }

  Future<void> _cambiarImpresora() async {
    final cambio = await mostrarSelectorImpresora(context, _impresora);
    if (!mounted || !cambio) return;
    final nombre = await _impresora.nombreGuardado();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Impresora: ${nombre ?? ''}')),
    );
  }

  Future<void> _avisarFalloImpresion(Object e) async {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Cobro guardado, pero no se imprimió: $e'),
        duration: const Duration(seconds: 10),
        action: SnackBarAction(label: 'Reintentar', onPressed: _imprimirComprobante),
      ),
    );
    // Si todavía no hay impresora guardada, se abre el selector directo
    if (await _impresora.macGuardada() == null && mounted) {
      await mostrarSelectorImpresora(context, _impresora);
    }
  }

  @override
  Widget build(BuildContext context) {
    final args = widget.args;
    final pagaresTexto = args.pagares
        .map((p) => 'Pagaré ${p.numero.toString().padLeft(2, '0')}')
        .join(', ');

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        title: const Text('Registrar cobro'),
        actions: [
          IconButton(
            icon: const Icon(Icons.print_outlined),
            tooltip: 'Cambiar impresora',
            onPressed: _cambiarImpresora,
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppColors.verdeOscuro,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('IMPORTE A COBRAR',
                    style: TextStyle(color: AppColors.verdeMenta, fontSize: 11)),
                const SizedBox(height: 4),
                Text(formatoMxn(args.total),
                    style: const TextStyle(
                        color: AppColors.blanco, fontSize: 36, fontWeight: FontWeight.w700)),
                const SizedBox(height: 4),
                Text('$pagaresTexto · Vence el ${args.pagares.first.fechaVencimiento.day}',
                    style: const TextStyle(color: AppColors.blanco)),
              ],
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  _FilaDetalle(label: 'Cliente', valor: args.cliente.nombre),
                  const Divider(height: 24),
                  _FilaDetalle(label: 'Crédito', valor: args.credito.folio),
                  const Divider(height: 24),
                  _FilaDetalle(label: 'Artículo', valor: args.credito.articulo),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Forma de pago',
                      style: TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppColors.verdeClaro,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Row(
                      children: [
                        Icon(Icons.payments_outlined, color: AppColors.verdeOscuro),
                        SizedBox(width: 12),
                        Expanded(
                          child: Text('Efectivo',
                              style: TextStyle(
                                  color: AppColors.verdeOscuro, fontWeight: FontWeight.w600)),
                        ),
                        Icon(Icons.check, color: AppColors.verdeOscuro),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppColors.durazno,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              children: [
                Icon(Icons.wifi_off, color: AppColors.duraznoTexto),
                SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Este cobro se guardará sin conexión',
                          style: TextStyle(
                              color: AppColors.duraznoTexto, fontWeight: FontWeight.w700)),
                      Text('Se añadirá al corte de hoy en este teléfono.',
                          style: TextStyle(color: AppColors.duraznoTexto, fontSize: 12)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.all(16),
        child: ElevatedButton.icon(
          onPressed: _guardando ? null : _confirmar,
          icon: const Icon(Icons.check),
          label: Text('Confirmar cobro de ${formatoMxn(args.total)}'),
        ),
      ),
    );
  }
}

class _FilaDetalle extends StatelessWidget {
  const _FilaDetalle({required this.label, required this.valor});

  final String label;
  final String valor;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(color: AppColors.textoSecundario)),
        Flexible(
          child: Text(valor,
              textAlign: TextAlign.end,
              style: const TextStyle(fontWeight: FontWeight.w600)),
        ),
      ],
    );
  }
}