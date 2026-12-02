import 'package:flutter/material.dart';

import '../app_scope.dart';
import 'note_footer.dart';
import 'state_views.dart';

/// 탭 화면 하나의 공통 틀: 스크롤 + 가운데 모은 본문 + 맨 아래 안내 띠(웹의 layout.tsx 의 main + SiteFooter).
/// [top] 은 본문 폭에 묶이지 않고 화면 너비 전체로 펼칠 것(첫 화면 사진 등).
class NotePage extends StatelessWidget {
  const NotePage({super.key, required this.children, this.top, this.controller});
  final List<Widget> children;
  final Widget? top;
  final ScrollController? controller;

  @override
  Widget build(BuildContext context) {
    final home = AppScope.of(context).home;
    return ListView(
      controller: controller,
      children: [
        ?top,
        CenteredBody(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 20, 16, 32),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (var i = 0; i < children.length; i++) ...[
                  if (i > 0) const SizedBox(height: 24),
                  children[i],
                ],
              ],
            ),
          ),
        ),
        ListenableBuilder(listenable: home, builder: (context, _) => NoteFooter(notice: home.data?.notice)),
      ],
    );
  }
}
