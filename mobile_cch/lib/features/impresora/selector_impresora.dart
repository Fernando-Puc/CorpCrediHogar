import 'package:flutter/material.dart';
import 'package:print_bluetooth_thermal/print_bluetooth_thermal.dart';
import '../../core/impresion/impresora_service.dart';

Future<bool> mostrarSelectorImpresora(
  BuildContext context,
  ImpresoraService servicio,
) async {
  final elegida = await showModalBottomSheet<BluetoothInfo>(
    context: context,
    isScrollControlled: true,
    builder: (_) => _SelectorSheet(servicio: servicio),
  );
  if (elegida == null) return false;
  await servicio.seleccionar(elegida);
  return true;
}

bool _pareceImpresora(String nombre) {
  final n = nombre.toUpperCase();
  return ['MP', 'PRINT', 'POS', '58', 'THERMAL'].any((k) => n.contains(k));
}

class _SelectorSheet extends StatelessWidget {
  const _SelectorSheet({required this.servicio});

  final ImpresoraService servicio;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: FutureBuilder<List<BluetoothInfo>>(
        future: servicio.emparejadas(),
        builder: (context, snap) {
          if (snap.connectionState != ConnectionState.done) {
            return const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            );
          }
          if (snap.hasError) {
            return Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Error: ${snap.error}'),
            );
          }

          final lista = [...snap.data!]
            ..sort((a, b) => _pareceImpresora(b.name)
                .toString()
                .compareTo(_pareceImpresora(a.name).toString()));

          if (lista.isEmpty) {
            return const Padding(
              padding: EdgeInsets.all(24),
              child: Text(
                'No hay dispositivos emparejados. Empareja la impresora en Configuración > Bluetooth.',
              ),
            );
          }

          return Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text('Elige tu impresora',
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
              ),
              Flexible(
                child: ListView(
                  shrinkWrap: true,
                  children: [
                    for (final d in lista)
                      ListTile(
                        leading: Icon(_pareceImpresora(d.name)
                            ? Icons.print
                            : Icons.bluetooth),
                        title: Text(d.name),
                        subtitle: Text(d.macAdress),
                        onTap: () => Navigator.pop(context, d),
                      ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}