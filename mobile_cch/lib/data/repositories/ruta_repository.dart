import '../models/cliente.dart';

class RutaResumen {
  const RutaResumen({
    required this.nombre,
    required this.zona,
    required this.visitasCompletadas,
    required this.totalVisitas,
  });

  final String nombre;
  final String zona;
  final int visitasCompletadas;
  final int totalVisitas;
}

abstract class RutaRepository {
  Future<RutaResumen> obtenerResumen();
  Future<List<Cliente>> obtenerClientes();
}

class RutaRepositoryMock implements RutaRepository {
  @override
  Future<RutaResumen> obtenerResumen() async {
    return const RutaResumen(
      nombre: 'Ruta Norte',
      zona: 'Zona Norte',
      visitasCompletadas: 5,
      totalVisitas: 12,
    );
  }

  @override
  Future<List<Cliente>> obtenerClientes() async {
    return const [
      Cliente(id: '1', numeroParada: 5, nombre: 'María López', direccion: 'Av. Lucero 240', estado: EstadoVisita.alDia),
      Cliente(id: '2', numeroParada: 6, nombre: 'Jorge Méndez', direccion: 'Calle Fresno 18', estado: EstadoVisita.porVisitar),
      Cliente(id: '3', numeroParada: 7, nombre: 'Patricia Ruiz', direccion: 'Calle Olivo 31', estado: EstadoVisita.porVisitar),
      Cliente(id: '4', numeroParada: 8, nombre: 'Luis Hernández', direccion: 'Av. Norte 105', estado: EstadoVisita.porVisitar),
      Cliente(id: '5', numeroParada: 9, nombre: 'Elena Vargas', direccion: 'Calle Pino 76', estado: EstadoVisita.porVisitar),
    ];
  }
}