import 'package:flutter/material.dart';
import '../../app/theme/app_colors.dart';
import '../../data/models/cliente.dart';
import '../../data/repositories/ruta_repository.dart';
import 'package:go_router/go_router.dart';

class RutaPage extends StatefulWidget {
  const RutaPage({super.key, required this.repositorio});

  final RutaRepository repositorio;

  @override
  State<RutaPage> createState() => _RutaPageState();
}

class _RutaPageState extends State<RutaPage> {
  final _buscador = TextEditingController();
  String _texto = '';

  @override
  void dispose() {
    _buscador.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 72,
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('COBRANZA EN CAMPO',
                style: TextStyle(fontSize: 11, letterSpacing: 1.2, color: AppColors.textoSecundario)),
            Text('Ruta de hoy', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700)),
          ],
        ),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 16),
            child: Chip(label: Text('En línea'), avatar: Icon(Icons.wifi, size: 16)),
          ),
        ],
      ),
      body: FutureBuilder<RutaResumen>(
        future: widget.repositorio.obtenerResumen(),
        builder: (context, resumenSnap) {
          if (!resumenSnap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final resumen = resumenSnap.data!;
          return FutureBuilder<List<Cliente>>(
            future: widget.repositorio.obtenerClientes(),
            builder: (context, clientesSnap) {
              if (!clientesSnap.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              final clientes = clientesSnap.data!
                  .where((c) => c.nombre.toLowerCase().contains(_texto.toLowerCase()) ||
                      c.direccion.toLowerCase().contains(_texto.toLowerCase()))
                  .toList();

              return ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  _TarjetaResumen(resumen: resumen),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _buscador,
                    onChanged: (v) => setState(() => _texto = v),
                    decoration: const InputDecoration(
                      hintText: 'Buscar por nombre o dirección',
                      prefixIcon: Icon(Icons.search),
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Clientes de la ruta',
                          style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                      Text('${clientes.length} clientes',
                          style: const TextStyle(color: AppColors.textoSecundario)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Card(
                    child: Column(
                      children: [
                        for (final c in clientes) _FilaCliente(cliente: c),
                      ],
                    ),
                  ),
                ],
              );
            },
          );
        },
      ),
      bottomNavigationBar: NavigationBar(
        destinations: [
          NavigationDestination(icon: Icon(Icons.route), label: 'Ruta'),
          NavigationDestination(icon: Icon(Icons.description_outlined), label: 'Corte'),
        ],
        selectedIndex: 0,
      ),
    );
  }
}

class _TarjetaResumen extends StatelessWidget {
  const _TarjetaResumen({required this.resumen});

  final RutaResumen resumen;

  @override
  Widget build(BuildContext context) {
    final progreso = resumen.visitasCompletadas / resumen.totalVisitas;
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
              Text('RUTA ${resumen.zona.toUpperCase()}',
                  style: const TextStyle(color: AppColors.verdeMenta, fontSize: 11)),
              Text(
                '${resumen.visitasCompletadas.toString().padLeft(2, '0')} / ${resumen.totalVisitas}',
                style: const TextStyle(color: AppColors.blanco, fontSize: 32, fontWeight: FontWeight.w700),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(resumen.nombre, style: const TextStyle(color: AppColors.blanco, fontSize: 24)),
          const SizedBox(height: 12),
          LinearProgressIndicator(
            value: progreso,
            color: AppColors.verdeMenta,
            backgroundColor: Colors.white24,
          ),
        ],
      ),
    );
  }
}

class _FilaCliente extends StatelessWidget {
  const _FilaCliente({required this.cliente});

  final Cliente cliente;

  @override
  Widget build(BuildContext context) {
    final (etiqueta, colorFondo, colorTexto) = switch (cliente.estado) {
      EstadoVisita.alDia => ('Al día', AppColors.verdeClaro, AppColors.exito),
      EstadoVisita.venceHoy => ('Vence hoy', AppColors.durazno, AppColors.duraznoTexto),
      EstadoVisita.porVisitar => ('Por visitar', AppColors.fondo, AppColors.textoSecundario),
    };

    return ListTile(
      leading: CircleAvatar(
        backgroundColor: AppColors.fondo,
        child: Text(cliente.numeroParada.toString().padLeft(2, '0'),
            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
      ),
      title: Text(cliente.nombre, style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Text(cliente.direccion),
      trailing: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: colorFondo, borderRadius: BorderRadius.circular(12)),
        child: Text(etiqueta, style: TextStyle(color: colorTexto, fontSize: 12)),
      ),
      onTap: () => context.push('/ruta/cliente/${cliente.id}'),
    );
  }
}