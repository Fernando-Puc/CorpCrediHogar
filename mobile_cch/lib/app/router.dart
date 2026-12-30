import 'package:go_router/go_router.dart';
import '../data/repositories/cliente_repository.dart';
import '../data/repositories/cobro_repository.dart';
import '../data/repositories/credito_repository.dart';
import '../data/repositories/ruta_repository.dart';
import '../features/cliente/ficha_cliente_page.dart';
import '../features/cobro/cobro_args.dart';
import '../features/cobro/cobro_page.dart';
import '../features/pagares/pagares_page.dart';
import '../features/ruta/ruta_page.dart';

final _rutaRepo = RutaRepositoryMock();
final _clienteRepo = ClienteRepositoryMock();
final _creditoRepo = CreditoRepositoryMock();
final _cobroRepo = CobroRepositoryMock();

final router = GoRouter(
  initialLocation: '/ruta',
  routes: [
    GoRoute(
      path: '/ruta',
      builder: (context, state) => RutaPage(repositorio: _rutaRepo),
    ),
    GoRoute(
      path: '/ruta/cliente/:clienteId',
      builder: (context, state) => FichaClientePage(
        clienteId: state.pathParameters['clienteId']!,
        repositorio: _clienteRepo,
      ),
    ),
    GoRoute(
      path: '/credito/:creditoId',
      builder: (context, state) => PagaresPage(
        creditoId: state.pathParameters['creditoId']!,
        repositorio: _creditoRepo,
      ),
    ),
    GoRoute(
      path: '/cobro',
      builder: (context, state) => CobroPage(
        args: state.extra! as CobroArgs,
        repositorio: _cobroRepo,
      ),
    ),
  ],
);