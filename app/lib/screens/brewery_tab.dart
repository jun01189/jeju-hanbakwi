import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../theme.dart';
import 'brewery_screen.dart';
import 'trip_screen.dart';

/// 양조장 탭 — 웹 메뉴의 ④ 양조장 이야기와 ⑤ 양조장 여행을 위쪽 탭 두 개로 묶었습니다(아래 탭이 다섯 칸을 넘지 않게).
/// 첫 화면의 "양조장 여행 코스" 버튼처럼 다른 곳에서 여행 쪽을 열라고 하면([ShellController.breweryTrip]) 그쪽으로 넘깁니다.
class BreweryTab extends StatefulWidget {
  const BreweryTab({super.key});

  @override
  State<BreweryTab> createState() => _BreweryTabState();
}

class _BreweryTabState extends State<BreweryTab> with SingleTickerProviderStateMixin {
  late final TabController _tabs = TabController(length: 2, vsync: this);
  ShellController? _shell;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_shell == null) {
      _shell = AppScope.of(context).shell..addListener(_follow);
      _follow();
    }
  }

  /// 탭 이동 요청을 따라갑니다. 양조장 탭으로 오면서 이야기/여행을 골라 달라고 했을 때만 넘깁니다.
  void _follow() {
    final shell = _shell!;
    final trip = shell.breweryTrip;
    if (shell.tab == NoteTab.brewery && trip != null) _tabs.animateTo(trip ? 1 : 0);
  }

  @override
  void dispose() {
    _shell?.removeListener(_follow);
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Material(
          color: AppColors.sand,
          child: TabBar(controller: _tabs, tabs: const [Tab(text: '양조장 이야기'), Tab(text: '양조장 여행')]),
        ),
        Expanded(
          child: TabBarView(controller: _tabs, children: const [BreweryScreen(), TripScreen()]),
        ),
      ],
    );
  }
}
