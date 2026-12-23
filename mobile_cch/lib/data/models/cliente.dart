enum EstadoVisita { alDia, venceHoy, porVisitar }

class Cliente {
  const Cliente({
    required this.id,
    required this.numeroParada,
    required this.nombre,
    required this.direccion,
    required this.estado,
  });

  final String id;
  final int numeroParada;
  final String nombre;
  final String direccion;
  final EstadoVisita estado;
}