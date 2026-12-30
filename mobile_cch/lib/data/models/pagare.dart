enum EstadoPagare { pendiente, pagado }

class Pagare {
  const Pagare({
    required this.id,
    required this.numero,
    required this.monto,
    required this.fechaVencimiento,
    required this.estado,
    this.fechaPago,
  });

  final String id;
  final int numero;
  final double monto;
  final DateTime fechaVencimiento;
  final EstadoPagare estado;
  final DateTime? fechaPago;
}