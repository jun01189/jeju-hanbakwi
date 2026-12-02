import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'app_scope.dart';
import 'controllers/load_controller.dart';
import 'models/note_home.dart';
import 'brand.dart';
import 'screens/home_shell.dart';
import 'storage/note_store.dart';
import 'theme.dart';

/// 앱의 뿌리. api 와 저장소를 밖에서 받으므로 테스트에서 가짜를 넣을 수 있습니다.
class NoteApp extends StatefulWidget {
  const NoteApp({super.key, required this.api, required this.store});
  final ApiClient api;
  final NoteStore store;

  @override
  State<NoteApp> createState() => _NoteAppState();
}

class _NoteAppState extends State<NoteApp> {
  final ShellController _shell = ShellController();
  late final LoadController<NoteHome> _home = LoadController(widget.api.getNoteHome)..load();

  @override
  void dispose() {
    _home.dispose();
    _shell.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AppScope(
      api: widget.api,
      store: widget.store,
      shell: _shell,
      home: _home,
      child: MaterialApp(
        title: Brand.name,
        debugShowCheckedModeBanner: false,
        theme: buildTheme(),
        home: const HomeShell(),
      ),
    );
  }
}
