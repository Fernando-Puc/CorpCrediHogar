
class Cobro {
  const Cobro({
    required this.id,
    required this.clienteId,
    required this.total,
    required this.formaPago,
    required this.creadoEn,
    this.sincronizado = false,
  });

  final String id;
  final String clienteId;
  final double total;
  final String formaPago;
  final DateTime creadoEn;
  final bool sincronizado;
}