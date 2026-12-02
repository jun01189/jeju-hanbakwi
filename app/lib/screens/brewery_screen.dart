// ④ 양조장 이야기 — 기획안 4장. 웹의 BreweryView.tsx. 자료는 서버(GET /note/brewery).
// 브랜드 이야기(타임라인) → 기업 정보 → 술이 만들어지는 과정 → 방문 정보(기업 확인 전이면 자리표시).
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/load_controller.dart';
import '../models/note_place.dart';
import '../theme.dart';
import '../widgets/links.dart';
import '../widgets/note_page.dart';
import '../widgets/note_parts.dart';
import '../widgets/state_views.dart';

class BreweryScreen extends StatefulWidget {
  const BreweryScreen({super.key});

  @override
  State<BreweryScreen> createState() => _BreweryScreenState();
}

class _BreweryScreenState extends State<BreweryScreen> with AutomaticKeepAliveClientMixin {
  late final LoadController<NoteBrewery> _brewery = LoadController(AppScope.of(context).api.getNoteBrewery)..load();

  // 위쪽 탭을 오가도 다시 불러오지 않게 화면을 살려 둡니다.
  @override
  bool get wantKeepAlive => true;

  @override
  void dispose() {
    _brewery.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return NotePage(
      children: [
        const PageIntro(title: '양조장 이야기', body: '술 공장이 아니라, 고려 시대부터 이어진 제주 증류주의 길을 잇는 문화 공간을 소개합니다.'),
        Loadable<NoteBrewery>(controller: _brewery, builder: (context, b) => _Story(b: b)),
      ],
    );
  }
}

class _Story extends StatelessWidget {
  const _Story({required this.b});
  final NoteBrewery b;

  @override
  Widget build(BuildContext context) {
    const small = TextStyle(fontSize: 12, color: AppColors.muted);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // ① 브랜드 이야기
        const SectionTitle('① 브랜드 이야기'),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            for (var i = 0; i < b.nameStory.length; i++) ...[
              if (i > 0) const Text('+', style: TextStyle(fontSize: 18, color: AppColors.muted)),
              NoteCard(
                fullWidth: false,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: b.nameStory[i].label,
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.primary),
                      ),
                      TextSpan(text: '  ${b.nameStory[i].text}', style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: 16),
        for (final t in b.timeline) _TimelineRow(item: t),
        const SizedBox(height: 28),

        // ② 기업 정보
        const SectionTitle('② 기업 정보'),
        const SizedBox(height: 10),
        NoteCard(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: InfoRows(labelWidth: 80, rows: [for (final row in b.company) (row.label, row.text)]),
        ),
        const SizedBox(height: 4),
        Text('출처: ${b.companySource}', style: small),
        const SizedBox(height: 28),

        // ③ 술이 만들어지는 과정
        const SectionTitle('③ 술이 만들어지는 과정'),
        const SizedBox(height: 10),
        for (var i = 0; i < b.process.length; i++)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: NoteCard(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(
                    radius: 16,
                    backgroundColor: AppColors.primary,
                    child: Text('${i + 1}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Colors.white)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(b.process[i].label, style: const TextStyle(fontWeight: FontWeight.w700)),
                        Text(b.process[i].text, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        Text(b.processNote, style: small),
        const SizedBox(height: 28),

        // ④ 방문 정보
        const SectionTitle('④ 방문 정보'),
        const SizedBox(height: 10),
        for (final notice in b.fixedNotices)
          Padding(padding: const EdgeInsets.only(bottom: 8), child: InfoBox(text: notice)),
        NoteCard(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              InfoRows(rows: b.visit),
              const Divider(color: AppColors.line, height: 1),
              const SizedBox(height: 10),
              const Row(
                children: [
                  Icon(Icons.directions_bus_outlined, size: 16, color: AppColors.muted),
                  SizedBox(width: 4),
                  Text('오시는 길 (대중교통)', style: TextStyle(fontSize: 14, color: AppColors.muted)),
                ],
              ),
              const SizedBox(height: 4),
              Text(b.transit, style: const TextStyle(fontSize: 14)),
              if (b.transitUrl.isNotEmpty) LinkText('제주 버스정보 열기', url: b.transitUrl),
              const SizedBox(height: 8),
            ],
          ),
        ),
        const SizedBox(height: 12),
        NoteCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('양조장이 있는 곳 · 구좌읍 일대', style: TextStyle(fontWeight: FontWeight.w700)),
              const Text('상세 주소는 기업 확인 후 표시', style: small),
              const SizedBox(height: 10),
              MapLinks(query: b.mapQuery, label: '탐라아라길 양조장이 있는 구좌읍'),
            ],
          ),
        ),
        const SizedBox(height: 12),
        for (final e in b.experiences)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: NoteCard(
              borderColor: AppColors.secondary,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(e.label, style: const TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Text(e.text, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// 왼쪽 버건디 선 위의 동그라미와 시대 · 제목 · 글.
class _TimelineRow extends StatelessWidget {
  const _TimelineRow({required this.item});
  final TimelineItem item;

  @override
  Widget build(BuildContext context) {
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 24,
            child: Stack(
              alignment: Alignment.topCenter,
              children: [
                const VerticalDivider(color: AppColors.primary, thickness: 2, width: 2),
                Container(
                  margin: const EdgeInsets.only(top: 4),
                  width: 14,
                  height: 14,
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    shape: BoxShape.circle,
                    border: Border.all(color: AppColors.primary, width: 2),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.era, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
                  Text(item.title, style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text(item.body, style: const TextStyle(fontSize: 14, height: 1.5)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
