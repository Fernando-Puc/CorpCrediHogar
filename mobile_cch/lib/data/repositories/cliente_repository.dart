import '../models/cliente.dart';
import '../models/credito.dart';

class ResumenEfectividad {
  const ResumenEfectividad({
    required this.pagadosATiempo,
    required this.totalEvaluados,
  });

  final int pagadosATiempo;
  final int totalEvaluados;

  int get porcentaje =>
      totalEvaluados == 0 ? 0 : ((pagadosATiempo / totalEvaluados) * 100).round();
}

class FichaCliente {
  const FichaCliente({
    required this.cliente,
    required this.efectividad,
    required this.creditos,
  });

  final Cliente cliente;
  final ResumenEfectividad efectividad;
  final List<Credito> creditos;
}

abstract class ClienteRepository {
  Future<FichaCliente> obtenerFicha(String clienteId);
}

class ClienteRepositoryMock implements ClienteRepository {
  @override
  Future<FichaCliente> obtenerFicha(String clienteId) async {
    return const FichaCliente(
      cliente: Cliente(
        id: '1',
        numeroParada: 5,
        nombre: 'María López',
        direccion: 'Av. Lucero 240 · Col. Centro',
        estado: EstadoVisita.alDia,
      ),
      efectividad: ResumenEfectividad(pagadosATiempo: 6, totalEvaluados: 7),
      creditos: [
        Credito(
          id: 'CR-2048',
          folio: 'CR-2048',
          articulo: 'Refrigerador Mabe 11 pies',
          pagaresPagados: 7,
          totalPagares: 12,
          saldo: 2600,
        ),
        Credito(
          id: 'CR-1987',
          folio: 'CR-1987',
          articulo: 'Lavadora Acros 16 kg',
          pagaresPagados: 0,
          totalPagares: 10,
          saldo: 3800,
        ),
      ],
    );
  }
}