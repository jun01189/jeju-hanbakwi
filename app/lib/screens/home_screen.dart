// 홈 — 기획안 6-1 "제주 술 이야기 한 편의 시 — 메인 비주얼". 웹의 components/note/HomeView.tsx 를 옮겼습니다.
// 제주 풍경 첫 화면 → 소개 한 줄 → 알기 · 찾기 · 경험하기 → 풍경 띠(여행) → 사계절 꽃 달력 → 메뉴 목차.
// 시 구절과 꽃 이야기는 서버(GET /note)에서 받고, 받기 전에도 첫 화면이 비지 않도록 제목 · 사진은 바로 그립니다.
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../format.dart';
import '../models/note_home.dart';
import '../theme.dart';
import '../widgets/home_photos.dart';
import '../widgets/links.dart';
import '../widgets/note_page.dart';
import '../widgets/note_parts.dart';

/// 메뉴 하나로 가는 길: 어느 탭인지, 양조장 탭이면 "여행" 쪽인지.
typedef _MenuTarget = (NoteMenu, NoteTab, bool);

const List<_MenuTarget> _menuTargets = [
  (NoteMenu.taste, NoteTab.taste, false),
  (NoteMenu.products, NoteTab.products, false),
  (NoteMenu.where, NoteTab.where, false),
  (NoteMenu.brewery, NoteTab.brewery, false),
  (NoteMenu.trip, NoteTab.brewery, true),
];

/// 알기 · 찾기 · 경험하기. menus 는 위 [_menuTargets] 의 번호.
const _flows = [
  ('01', '알다', '어렵게 느껴지던 전통주를 좋아하는 계절과 맛, 제주 이야기로 시작합니다.', [0, 1]),
  ('02', '찾다', '제주 술을 어디서 만날 수 있는지, 여행 동선 위에서 찾아봅니다.', [2]),
  ('03', '경험하다', '양조장 이야기를 읽고, 오름과 바다를 지나는 여행 코스에서 만납니다.', [3, 4]),
];

/// 꽃 달력의 계절 점 색과 영문 이름
const _seasonAccent = {
  '겨울': (Color(0xFFC2414B), 'Winter'),
  '봄': (Color(0xFFD9B23A), 'Spring'),
  '가을': (Color(0xFFCFCAC0), 'Autumn'),
};

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final scope = AppScope.of(context);
    void go(_MenuTarget target) => scope.shell.go(target.$2, trip: target.$3);

    return ListenableBuilder(
      listenable: scope.home,
      builder: (context, _) {
        final data = scope.home.data;
        return NotePage(
          top: _Hero(data: data, onTaste: () => go(_menuTargets[0]), onTrip: () => go(_menuTargets[4])),
          children: [
            const _Intro(),
            _Flows(onGo: go),
            _Band(onTrip: () => go(_menuTargets[4])),
            _FlowerCalendar(flowers: data?.flowers ?? const [], error: scope.home.error, onRetry: scope.home.load),
            _Contents(onGo: go),
          ],
        );
      },
    );
  }
}

/// 메인 비주얼 — 제주 바다 · 한라산 앞의 술 사진 위에 제목과 시 구절, 버튼 두 개.
class _Hero extends StatelessWidget {
  const _Hero({required this.data, required this.onTaste, required this.onTrip});
  final NoteHome? data;
  final VoidCallback onTaste;
  final VoidCallback onTrip;

  @override
  Widget build(BuildContext context) {
    const mist = Color(0xFFF4EFE6); // 사진의 밝은 하늘빛. 왼쪽 글자가 읽히도록 이 색으로 덮습니다.
    return SizedBox(
      height: 520,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(heroAsset, fit: BoxFit.cover, alignment: const Alignment(0.56, 0), semanticLabel: heroAlt),
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [mist.withValues(alpha: 0.95), mist.withValues(alpha: 0.8), mist.withValues(alpha: 0.35)],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 40, 24, 24),
            child: Container(
              padding: const EdgeInsets.only(left: 20),
              decoration: BoxDecoration(border: Border(left: BorderSide(color: AppColors.olive.withValues(alpha: 0.5)))),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Eyebrow('Jeju · ${Brand.tagline}'),
                  const SizedBox(height: 8),
                  Text(
                    data?.title ?? Brand.name,
                    style: const TextStyle(fontSize: 34, height: 1.15, fontWeight: FontWeight.w700, color: AppColors.olive),
                  ),
                  const SizedBox(height: 16),
                  for (final line in data?.poem ?? const <String>[])
                    Text(line, style: TextStyle(fontSize: 16, height: 1.6, color: AppColors.ink.withValues(alpha: 0.8))),
                  const SizedBox(height: 20),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: [
                      FilledButton.icon(
                        onPressed: onTaste,
                        style: FilledButton.styleFrom(backgroundColor: AppColors.olive),
                        icon: const Icon(Icons.arrow_forward, size: 16),
                        label: const Text('내 취향의 제주 술 찾기'),
                      ),
                      OutlinedButton(
                        onPressed: onTrip,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: AppColors.olive,
                          backgroundColor: Colors.white.withValues(alpha: 0.5),
                          side: BorderSide(color: AppColors.olive.withValues(alpha: 0.6)),
                        ),
                        child: const Text('양조장 여행 코스'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Intro extends StatelessWidget {
  const _Intro();

  @override
  Widget build(BuildContext context) {
    return const Column(
      children: [
        Eyebrow('Our Note'),
        Text(
          '술 한 병에 담긴 제주의 계절,\n그 이야기를 한 편의 시로 읽습니다.',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 22, height: 1.4, fontWeight: FontWeight.w700),
        ),
        SizedBox(height: 12),
        Text(
          '많이 마시는 법이 아니라, 이해하고 고르고 경험하는 법을 이야기합니다. 제주의 꽃과 신화, 바다와 사람의 이야기로 전통주를 만나 보세요.',
          textAlign: TextAlign.center,
          style: TextStyle(color: AppColors.muted, height: 1.6),
        ),
        SizedBox(height: 8),
        Text('만든 사람 · ${Brand.author}', style: TextStyle(fontSize: 12, color: AppColors.muted)),
      ],
    );
  }
}

class _Flows extends StatelessWidget {
  const _Flows({required this.onGo});
  final void Function(_MenuTarget target) onGo;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        for (final (no, title, body, menus) in _flows)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: NoteCard(
              padding: const EdgeInsets.all(22),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(no, style: const TextStyle(fontSize: 30, color: AppColors.gold)),
                  const SizedBox(height: 6),
                  Text(title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text(body, style: const TextStyle(fontSize: 14, height: 1.6, color: AppColors.muted)),
                  const SizedBox(height: 12),
                  for (final i in menus) _ArrowLink(label: _menuTargets[i].$1.label, onTap: () => onGo(_menuTargets[i])),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// 위에 선이 있는 "메뉴 이름 →" 한 줄.
class _ArrowLink extends StatelessWidget {
  const _ArrowLink({required this.label, required this.onTap});
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: const BoxDecoration(border: Border(top: BorderSide(color: AppColors.line))),
        child: Row(
          children: [
            Expanded(child: Text(label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
            const Icon(Icons.arrow_forward, size: 16),
          ],
        ),
      ),
    );
  }
}

/// 풍경 띠 — 하늘에서 본 성산일출봉 위에 여행 안내.
class _Band extends StatelessWidget {
  const _Band({required this.onTrip});
  final VoidCallback onTrip;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        color: AppColors.basalt,
        constraints: const BoxConstraints(minHeight: 340),
        child: Stack(
          children: [
            Positioned.fill(
              child: Image.network(
                bandPhoto.url,
                fit: BoxFit.cover,
                semanticLabel: bandPhoto.alt,
                // 인터넷이 안 되면 현무암색 바탕만 남깁니다.
                errorBuilder: (context, error, stack) => const SizedBox.shrink(),
              ),
            ),
            Positioned.fill(child: ColoredBox(color: AppColors.basalt.withValues(alpha: 0.55))),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 40, 24, 36),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Eyebrow('Brewery Journey'),
                  const Text(
                    '섬을 빚은 거인의 치맛자락을 따라,\n양조장으로 가는 길',
                    style: TextStyle(fontSize: 22, height: 1.4, fontWeight: FontWeight.w700, color: Colors.white),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    '성산의 해돋이, 구좌의 오름과 바다를 지나 술이 익어 가는 곳까지. 시음이 있는 날은 버스와 택시로 여유 있게 다녀오세요.',
                    style: TextStyle(color: Colors.white70, height: 1.6),
                  ),
                  const SizedBox(height: 16),
                  TextButton.icon(
                    onPressed: onTrip,
                    style: TextButton.styleFrom(foregroundColor: Colors.white, padding: EdgeInsets.zero),
                    icon: const Icon(Icons.arrow_forward, size: 16),
                    label: const Text('나에게 맞는 여행 코스 보기', style: TextStyle(fontWeight: FontWeight.w700)),
                  ),
                  const SizedBox(height: 8),
                  LinkText('사진: ${bandPhoto.credit}', url: bandPhoto.source, size: 10, color: Colors.white60),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 사계절 꽃 달력 — 깊은 올리브 띠 위에 샴페인 골드 글자.
class _FlowerCalendar extends StatelessWidget {
  const _FlowerCalendar({required this.flowers, required this.error, required this.onRetry});
  final List<NoteFlower> flowers;
  final String? error;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(22, 40, 22, 32),
      decoration: BoxDecoration(color: AppColors.cellar, borderRadius: BorderRadius.circular(AppRadius.card)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Center(child: Eyebrow('Flower Calendar')),
          const Text(
            '제주 사계절 꽃 달력',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: Colors.white),
          ),
          const SizedBox(height: 8),
          const Text(
            '겨울 동백에서 봄 유채, 가을 메밀까지 — 꽃술에 담긴 계절',
            textAlign: TextAlign.center,
            style: TextStyle(color: Colors.white70),
          ),
          const SizedBox(height: 24),
          // 서버에 닿지 못하면 꽃 이야기 대신 안내와 다시 시도 버튼(화면은 죽지 않음)
          if (flowers.isEmpty && error != null) ...[
            Text(error!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white70)),
            TextButton(onPressed: onRetry, child: const Text('다시 시도', style: TextStyle(color: AppColors.gold))),
          ],
          for (final flower in flowers) _FlowerItem(flower: flower),
        ],
      ),
    );
  }
}

class _FlowerItem extends StatelessWidget {
  const _FlowerItem({required this.flower});
  final NoteFlower flower;

  @override
  Widget build(BuildContext context) {
    final accent = _seasonAccent[flower.season];
    return Container(
      margin: const EdgeInsets.only(bottom: 20),
      padding: const EdgeInsets.only(top: 18),
      decoration: BoxDecoration(border: Border(top: BorderSide(color: AppColors.gold.withValues(alpha: 0.5)))),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 10,
                height: 10,
                decoration: BoxDecoration(color: accent?.$1 ?? AppColors.gold, shape: BoxShape.circle),
              ),
              const SizedBox(width: 8),
              Text(
                '${(accent?.$2 ?? '').toUpperCase()} · ${flower.season}',
                style: const TextStyle(fontSize: 11, letterSpacing: 2.5, fontWeight: FontWeight.w700, color: Colors.white60),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(flower.name, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, color: AppColors.gold)),
          const SizedBox(height: 6),
          Text(flower.story, style: const TextStyle(fontSize: 14, height: 1.6, color: Colors.white70)),
        ],
      ),
    );
  }
}

/// 노트의 차례 — 다섯 메뉴 목차.
class _Contents extends StatelessWidget {
  const _Contents({required this.onGo});
  final void Function(_MenuTarget target) onGo;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.only(bottom: 12),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.ink))),
          child: const Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(child: Text('노트의 차례', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700))),
              Text('CONTENTS', style: TextStyle(fontSize: 11, letterSpacing: 3, color: AppColors.gold)),
            ],
          ),
        ),
        for (var i = 0; i < _menuTargets.length; i++)
          InkWell(
            onTap: () => onGo(_menuTargets[i]),
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: 16),
              decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.line))),
              child: Row(
                children: [
                  SizedBox(
                    width: 44,
                    child: Text(twoDigits(i + 1), style: const TextStyle(fontSize: 20, color: AppColors.gold)),
                  ),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_menuTargets[i].$1.label, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                        Text(_menuTargets[i].$1.note, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                      ],
                    ),
                  ),
                  const Icon(Icons.arrow_forward, size: 18, color: AppColors.muted),
                ],
              ),
            ),
          ),
      ],
    );
  }
}
