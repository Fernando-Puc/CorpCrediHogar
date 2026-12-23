class Credito {
  const Credito({
    required this.id,
    required this.folio,
    required this.articulo,
    required this.pagaresPagados,
    required this.totalPagares,
    required this.saldo,
  });

  final String id;
  final String folio;
  final String articulo;
  final int pagaresPagados;
  final int totalPagares;
  final double saldo;
}