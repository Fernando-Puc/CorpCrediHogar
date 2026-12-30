import '../models/cobro.dart';

abstract class CobroRepository {
  Future<Cobro> registrar({
    required String clienteId,
    required List<String> pagareIds,
    required double total,
    required String formaPago,
  });
}

class CobroRepositoryMock implements CobroRepository {
  final List<Cobro> _cobros = [];

  @override
  Future<Cobro> registrar({
    required String clienteId,
    required List<String> pagareIds,
    required double total,
    required String formaPago,
  }) async {
    // pagareIds se guardará en CobroDetalles cuando conectemos Drift
    final cobro = Cobro(
      id: DateTime.now().microsecondsSinceEpoch.toString(),
      clienteId: clienteId,
      total: total,
      formaPago: formaPago,
      creadoEn: DateTime.now(),
    );
    _cobros.add(cobro);
    return cobro;
  }
}