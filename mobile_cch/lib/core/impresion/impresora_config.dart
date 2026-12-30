import 'package:shared_preferences/shared_preferences.dart';

class ImpresoraConfig {
  static const _kMac = 'impresora_mac';
  static const _kNombre = 'impresora_nombre';

  Future<void> guardar(String mac, String nombre) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kMac, mac);
    await prefs.setString(_kNombre, nombre);
  }

  Future<String?> macGuardada() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kMac);
  }

  Future<String?> nombreGuardado() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kNombre);
  }
}