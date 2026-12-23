import 'package:go_router/go_router.dart';
import '../data/repositories/cliente_repository.dart';
import '../data/repositories/ruta_repository.dart';
import '../features/cliente/ficha_cliente_page.dart';
import '../features/ruta/ruta_page.dart';

final _rutaRepo = RutaRepositoryMock();
final _clienteRepo = ClienteRepositoryMock();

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
  ],
);