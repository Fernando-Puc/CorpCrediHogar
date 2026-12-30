import '../../data/models/cliente.dart';
import '../../data/models/credito.dart';
import '../../data/models/pagare.dart';

class CobroArgs {
  const CobroArgs({
    required this.cliente,
    required this.credito,
    required this.pagares,
  });

  final Cliente cliente;
  final Credito credito;
  final List<Pagare> pagares;

  double get total => pagares.fold(0, (suma, p) => suma + p.monto);
}