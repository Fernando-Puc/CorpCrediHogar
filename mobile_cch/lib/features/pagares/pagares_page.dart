import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../app/theme/app_colors.dart';
import '../../core/formatters/dinero.dart';
import '../../core/formatters/fecha.dart';
import '../../data/models/pagare.dart';
import '../../data/repositories/credito_repository.dart';
import '../cobro/cobro_args.dart';

class PagaresPage extends StatefulWidget {
  const PagaresPage({super.key, required this.creditoId, required this.repositorio});

  final String creditoId;
  final CreditoRepository repositorio;

  @override
  State<PagaresPage> createState() => _PagaresPageState();
}

class _PagaresPageState extends State<PagaresPage> {
  late final Future<DetalleCredito> _detalle;

  @override
  void initState() {
    super.initState();
    _detalle = widget.repositorio.obtenerDetalle(widget.creditoId);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        title: const Text('Pagarés'),
      ),
      body: FutureBuilder<DetalleCredito>(
        future: _detalle,
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final detalle = snap.data!;
          final credito = detalle.credito;
          final pendientes = detalle.pagares
              .where((p) => p.estado == EstadoPagare.pendiente)
              .toList();
          final pagados = detalle.pagares
              .where((p) => p.estado == EstadoPagare.pagado)
              .toList()
              .reversed
              .toList();

          return ListView(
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
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(credito.articulo.toUpperCase(),
                            style: const TextStyle(color: AppColors.verdeMenta, fontSize: 11)),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppColors.verdeMenta,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            '${credito.pagaresPagados} de ${credito.totalPagares} pagados',
                            style: const TextStyle(color: AppColors.verdeOscuro, fontSize: 12),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(formatoMxn(credito.saldo),
                        style: const TextStyle(
                            color: AppColors.blanco, fontSize: 32, fontWeight: FontWeight.w700)),
                    const Text('Saldo pendiente · MXN',
                        style: TextStyle(color: AppColors.blanco)),
                    const SizedBox(height: 12),
                    LinearProgressIndicator(
                      value: credito.pagaresPagados / credito.totalPagares,
                      color: AppColors.verdeMenta,
                      backgroundColor: Colors.white24,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              _Encabezado(titulo: 'Pendientes', cantidad: pendientes.length),
              const SizedBox(height: 8),
              Card(
                child: Column(
                  children: [
                    for (final p in pendientes) _FilaPagare(pagare: p),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              _Encabezado(titulo: 'Pagados', cantidad: pagados.length),
              const SizedBox(height: 8),
              Card(
                child: Column(
                  children: [
                    for (final p in pagados) _FilaPagare(pagare: p),
                  ],
                ),
              ),
            ],
          );
        },
      ),
            bottomNavigationBar: FutureBuilder<DetalleCredito>(
        future: _detalle,
        builder: (context, snap) {
          if (!snap.hasData) return const SizedBox.shrink();
          final detalle = snap.data!;
          final pendientes = detalle.pagares
              .where((p) => p.estado == EstadoPagare.pendiente)
              .toList();
          if (pendientes.isEmpty) return const SizedBox.shrink();
          final siguiente = pendientes.first;
          return SafeArea(
            minimum: const EdgeInsets.all(16),
            child: ElevatedButton.icon(
              onPressed: () => context.push(
                '/cobro',
                extra: CobroArgs(
                  cliente: detalle.cliente,
                  credito: detalle.credito,
                  pagares: [siguiente],
                ),
              ),
              icon: const Icon(Icons.payments_outlined),
              label: Text('Cobrar pagaré ${siguiente.numero.toString().padLeft(2, '0')}'),
            ),
          );
        },
      ),
    );
  }
}

class _Encabezado extends StatelessWidget {
  const _Encabezado({required this.titulo, required this.cantidad});

  final String titulo;
  final int cantidad;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(titulo, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
        Text('$cantidad pagarés',
            style: const TextStyle(color: AppColors.textoSecundario)),
      ],
    );
  }
}

class _FilaPagare extends StatelessWidget {
  const _FilaPagare({required this.pagare});

  final Pagare pagare;

  @override
  Widget build(BuildContext context) {
    final pagado = pagare.estado == EstadoPagare.pagado;
    final numero = pagare.numero.toString().padLeft(2, '0');

    final subtitulo = pagado
        ? 'Pagado el ${fechaCorta(pagare.fechaPago!)}'
        : 'Vence el ${fechaCorta(pagare.fechaVencimiento)}';

    return ListTile(
      leading: CircleAvatar(
        backgroundColor: pagado ? AppColors.verdeClaro : AppColors.fondo,
        child: Icon(
          pagado ? Icons.check : Icons.description_outlined,
          color: pagado ? AppColors.exito : AppColors.textoSecundario,
          size: 18,
        ),
      ),
      title: Text('Pagaré $numero', style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Text(subtitulo),
      trailing: Text(
        formatoMxn(pagare.monto),
        style: const TextStyle(fontWeight: FontWeight.w700),
      ),
    );
  }
}