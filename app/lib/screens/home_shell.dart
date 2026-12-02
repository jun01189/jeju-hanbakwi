import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../theme.dart';
import '../widgets/adult.dart';
import 'brewery_tab.dart';
import 'home_screen.dart';
import 'products_screen.dart';
import 'taste_screen.dart';
import 'where_screen.dart';

/// 아래 탭 다섯 개(웹 맨 위 메뉴 줄). 웹의 다섯 메뉴 가운데 "양조장 이야기 · 양조장 여행"은 한 탭 안에 둡니다.
/// 위에는 성인 확인 창(AdultGate)이 한 번 덮습니다.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  // 한 번 연 탭만 만듭니다. 앱을 켜자마자 다섯 화면이 한꺼번에 서버를 부르지 않게 하려는 것.
  final Set<NoteTab> _opened = {NoteTab.home};

  static const _destinations = [
    NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: '홈'),
    NavigationDestination(icon: Icon(Icons.tune_outlined), selectedIcon: Icon(Icons.tune), label: '취향'),
    NavigationDestination(icon: Icon(Icons.wine_bar_outlined), selectedIcon: Icon(Icons.wine_bar), label: '맛 프로필'),
    NavigationDestination(icon: Icon(Icons.storefront_outlined), selectedIcon: Icon(Icons.storefront), label: '판매처'),
    NavigationDestination(icon: Icon(Icons.map_outlined), selectedIcon: Icon(Icons.map), label: '양조장'),
  ];

  Widget _screen(NoteTab tab) => switch (tab) {
    NoteTab.home => const HomeScreen(),
    NoteTab.taste => const TasteScreen(),
    NoteTab.products => const ProductsScreen(),
    NoteTab.where => const WhereScreen(),
    NoteTab.brewery => const BreweryTab(),
  };

  @override
  Widget build(BuildContext context) {
    final shell = AppScope.of(context).shell;
    return ListenableBuilder(
      listenable: shell,
      builder: (context, _) {
        _opened.add(shell.tab);
        return Scaffold(
          appBar: AppBar(
            titleSpacing: 16,
            // 좁은 휴대폰에서는 영문 이름이 먼저 줄어 사라지고, 서비스 이름은 끝까지 남습니다.
            title: const Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(Brand.name, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700)),
                SizedBox(width: 8),
                Flexible(
                  child: Padding(
                    padding: EdgeInsets.only(bottom: 3),
                    child: Text(
                      'JEJU SOOL NOTE',
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.fade,
                      style: TextStyle(fontSize: 9, fontWeight: FontWeight.w700, letterSpacing: 2.5, color: AppColors.gold),
                    ),
                  ),
                ),
              ],
            ),
          ),
          body: Stack(
            children: [
              IndexedStack(
                index: shell.tab.index,
                children: [
                  for (final tab in NoteTab.values) _opened.contains(tab) ? _screen(tab) : const SizedBox.shrink(),
                ],
              ),
              const AdultGate(),
            ],
          ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: shell.tab.index,
            onDestinationSelected: (i) => shell.go(NoteTab.values[i]),
            destinations: _destinations,
          ),
        );
      },
    );
  }
}
