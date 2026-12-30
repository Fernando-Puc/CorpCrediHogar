import '../models/cliente.dart';
import '../models/credito.dart';
import '../models/pagare.dart';

class DetalleCredito {
  const DetalleCredito({
    required this.cliente,
    required this.credito,
    required this.pagares,
  });

  final Cliente cliente;
  final Credito credito;
  final List<Pagare> pagares;
}

abstract class CreditoRepository {
  Future<DetalleCredito> obtenerDetalle(String creditoId);
}

class CreditoRepositoryMock implements CreditoRepository {
  @override
  Future<DetalleCredito> obtenerDetalle(String creditoId) async {
    final pagares = [
      Pagare(id: 'p1', numero: 1, monto: 520, fechaVencimiento: DateTime(2026, 6, 17), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 6, 16)),
      Pagare(id: 'p2', numero: 2, monto: 520, fechaVencimiento: DateTime(2026, 7, 17), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 7, 17)),
      Pagare(id: 'p3', numero: 3, monto: 520, fechaVencimiento: DateTime(2026, 8, 17), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 8, 17)),
      Pagare(id: 'p4', numero: 4, monto: 520, fechaVencimiento: DateTime(2026, 9, 17), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 9, 17)),
      Pagare(id: 'p5', numero: 5, monto: 520, fechaVencimiento: DateTime(2026, 10, 17), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 10, 17)),
      Pagare(id: 'p6', numero: 6, monto: 520, fechaVencimiento: DateTime(2026, 11, 3), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 11, 3)),
      Pagare(id: 'p7', numero: 7, monto: 520, fechaVencimiento: DateTime(2026, 11, 10), estado: EstadoPagare.pagado, fechaPago: DateTime(2026, 11, 10)),
      Pagare(id: 'p8', numero: 8, monto: 520, fechaVencimiento: DateTime(2026, 12, 17), estado: EstadoPagare.pendiente),
      Pagare(id: 'p9', numero: 9, monto: 520, fechaVencimiento: DateTime(2026, 12, 24), estado: EstadoPagare.pendiente),
      Pagare(id: 'p10', numero: 10, monto: 520, fechaVencimiento: DateTime(2026, 12, 31), estado: EstadoPagare.pendiente),
      Pagare(id: 'p11', numero: 11, monto: 520, fechaVencimiento: DateTime(2027, 1, 7), estado: EstadoPagare.pendiente),
      Pagare(id: 'p12', numero: 12, monto: 520, fechaVencimiento: DateTime(2027, 1, 14), estado: EstadoPagare.pendiente),
    ];

    return DetalleCredito(
      cliente: const Cliente(
        id: '1',
        numeroParada: 5,
        nombre: 'Maria Lopez',
        direccion: 'Av. Lucero 240',
        estado: EstadoVisita.alDia,
      ),
      credito: const Credito(
        id: 'CR-2048',
        folio: 'CR-2048',
        articulo: 'Refrigerador Mabe 11 pies',
        pagaresPagados: 7,
        totalPagares: 12,
        saldo: 2600,
      ),
      pagares: pagares,
    );
  }
}