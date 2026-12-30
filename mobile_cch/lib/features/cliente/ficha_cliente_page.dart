import 'package:flutter/material.dart';
import '../../data/models/cliente.dart';
import 'package:go_router/go_router.dart';
import '../../app/theme/app_colors.dart';
import '../../core/formatters/dinero.dart';
import '../../data/models/credito.dart';
import '../../data/repositories/cliente_repository.dart';

class FichaClientePage extends StatefulWidget {
  const FichaClientePage({
    super.key,
    required this.clienteId,
    required this.repositorio,
  });

  final String clienteId;
  final ClienteRepository repositorio;

  @override
  State<FichaClientePage> createState() => _FichaClientePageState();
}

class _FichaClientePageState extends State<FichaClientePage> {
  late final Future<FichaCliente> _ficha;

  @override
  void initState() {
    super.initState();
    _ficha = widget.repositorio.obtenerFicha(widget.clienteId);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        title: const Text('Ficha del cliente'),
      ),
      body: FutureBuilder<FichaCliente>(
        future: _ficha,
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final ficha = snap.data!;
          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              _EncabezadoCliente(cliente: ficha.cliente),
              const SizedBox(height: 16),
              _TarjetaEfectividad(resumen: ficha.efectividad),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Créditos activos',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                  ),
                  Text(
                    '${ficha.creditos.length} créditos',
                    style: const TextStyle(color: AppColors.textoSecundario),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              for (final credito in ficha.creditos)
                _TarjetaCredito(credito: credito),
            ],
          );
        },
      ),
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.all(16),
        child: OutlinedButton.icon(
          onPressed: () => context.go('/ruta'),
          icon: const Icon(Icons.route),
          label: const Text('Volver a la ruta'),
          style: OutlinedButton.styleFrom(
            minimumSize: const Size.fromHeight(52),
          ),
        ),
      ),
    );
  }
}

class _EncabezadoCliente extends StatelessWidget {
  const _EncabezadoCliente({required this.cliente});

  final Cliente cliente;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'PARADA ${cliente.numeroParada.toString().padLeft(2, '0')} · RUTA NORTE',
              style: const TextStyle(
                fontSize: 11,
                color: AppColors.textoSecundario,
                letterSpacing: 1.2,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              cliente.nombre,
              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Row(
              children: [
                const Icon(
                  Icons.location_on_outlined,
                  size: 16,
                  color: AppColors.textoSecundario,
                ),
                const SizedBox(width: 4),
                Expanded(
                  child: Text(
                    cliente.direccion,
                    style: const TextStyle(color: AppColors.textoSecundario),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _TarjetaEfectividad extends StatelessWidget {
  const _TarjetaEfectividad({required this.resumen});

  final ResumenEfectividad resumen;

  @override
  Widget build(BuildContext context) {
    return Container(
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
              const Text(
                'EFECTIVIDAD DE PAGO',
                style: TextStyle(color: AppColors.verdeMenta, fontSize: 11),
              ),
              Text(
                '${resumen.porcentaje}%',
                style: const TextStyle(
                  color: AppColors.blanco,
                  fontSize: 32,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            '${resumen.pagadosATiempo} de ${resumen.totalEvaluados} pagarés pagados a tiempo',
            style: const TextStyle(color: AppColors.blanco),
          ),
          const SizedBox(height: 12),
          LinearProgressIndicator(
            value: resumen.totalEvaluados == 0
                ? 0
                : resumen.pagadosATiempo / resumen.totalEvaluados,
            color: AppColors.verdeMenta,
            backgroundColor: Colors.white24,
          ),
        ],
      ),
    );
  }
}

class _TarjetaCredito extends StatelessWidget {
  const _TarjetaCredito({required this.credito});

  final Credito credito;

  @override
  Widget build(BuildContext context) {
    final progreso = credito.totalPagares == 0
        ? 0.0
        : credito.pagaresPagados / credito.totalPagares;

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push('/credito/${credito.id}'),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.verdeClaro,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.kitchen_outlined,
                      color: AppColors.verdeOscuro,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          credito.articulo,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        Text(
                          credito.folio,
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppColors.textoSecundario,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(
                    Icons.chevron_right,
                    color: AppColors.textoSecundario,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '${credito.pagaresPagados} de ${credito.totalPagares} pagarés pagados',
                    style: const TextStyle(color: AppColors.textoSecundario),
                  ),
                  Text(
                    '${formatoMxn(credito.saldo)} de saldo',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              LinearProgressIndicator(
                value: progreso,
                color: AppColors.verdeOscuro,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
