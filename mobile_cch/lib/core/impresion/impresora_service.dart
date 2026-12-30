import 'package:permission_handler/permission_handler.dart';
import 'package:print_bluetooth_thermal/print_bluetooth_thermal.dart';
import 'impresora_config.dart';

class ImpresoraService {
  final _config = ImpresoraConfig();

  Future<void> pedirPermisos() async {
    final estados = await [
      Permission.bluetoothScan,
      Permission.bluetoothConnect,
    ].request();

    if (!estados.values.every((e) => e.isGranted)) {
      throw Exception('Permisos de Bluetooth denegados');
    }
  }

  Future<List<BluetoothInfo>> emparejadas() async {
    await pedirPermisos();
    return PrintBluetoothThermal.pairedBluetooths;
  }

  Future<String?> macGuardada() => _config.macGuardada();
  Future<String?> nombreGuardado() => _config.nombreGuardado();

  Future<void> seleccionar(BluetoothInfo dispositivo) async {
    await _config.guardar(dispositivo.macAdress, dispositivo.name);
    // Si estaba conectada a otra impresora, se cierra para conectar a la nueva
    await PrintBluetoothThermal.disconnect;
  }

  Future<void> imprimir(List<int> bytes) async {
    final mac = await _config.macGuardada();
    if (mac == null) {
      throw Exception('Sin impresora seleccionada');
    }

    await pedirPermisos();

    final conectada = await PrintBluetoothThermal.connectionStatus;
    if (!conectada) {
      final ok = await PrintBluetoothThermal.connect(macPrinterAddress: mac);
      if (!ok) {
        throw Exception('No se pudo conectar a la impresora guardada');
      }
    }

    final enviado = await PrintBluetoothThermal.writeBytes(bytes);
    if (!enviado) {
      throw Exception('La impresora no recibió el ticket');
    }
  }
}