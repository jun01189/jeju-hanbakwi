// ① 취향으로 찾기 — 웹의 components/note/TasteView.tsx 를 옮겼습니다.
// 위에 '나의 맛 구조'(슬라이더 4개 + 도수 + 향의 결)를 두고, [나의 맛 구조 확인]을 누르면 아래에 결과가 나타나고 그 자리로 내려갑니다.
// 규칙은 서버(POST /note/taste)가 지킵니다. 화면은 받은 1순위 술 하나를 사진과 함께 보여 줄 뿐입니다.
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/taste_controller.dart';
import '../format.dart';
import '../models/note_product.dart';
import '../models/note_taste.dart';
import '../note_rules.dart';
import '../theme.dart';
import '../widgets/adult.dart';
import '../widgets/drink_photo.dart';
import '../widgets/links.dart';
import '../widgets/note_page.dart';
import '../widgets/note_parts.dart';
import '../widgets/product_card.dart';
import '../widgets/state_views.dart';

/// 도수가 얼마나 맞는지에 따른 글자색
const _fitTone = {
  '도수 딱 맞음': AppColors.secondary,
  '도수 가까움': AppColors.secondary,
  '도수 차이 있음': AppColors.muted,
  '도수 미확인': AppColors.primaryDark,
};

class TasteScreen extends StatefulWidget {
  const TasteScreen({super.key});

  @override
  State<TasteScreen> createState() => _TasteScreenState();
}

class _TasteScreenState extends State<TasteScreen> {
  late final TasteController _c = TasteController(api: AppScope.of(context).api)..load();
  final GlobalKey _resultKey = GlobalKey();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  Future<void> _check() async {
    final future = _c.check();
    // 결과가 놓일 자리로 부드럽게 내려갑니다(휴대폰에서는 결과가 슬라이더 아래에 있으므로).
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final target = _resultKey.currentContext;
      if (target != null) {
        Scrollable.ensureVisible(target, duration: const Duration(milliseconds: 400), curve: Curves.easeOut);
      }
    });
    await future;
  }

  @override
  Widget build(BuildContext context) {
    return NotePage(
      children: [
        const PageIntro(
          title: '취향으로 찾기',
          body: '와인을 고르듯 드라이 ↔ 달콤 · 부드러운 ↔ 상큼한 · 가벼운 ↔ 묵직한 · 은은한 ↔ 강렬한, '
              '그리고 도수를 골라 제주 전통주 33종 가운데 나에게 맞는 술 한 가지를 찾아보세요.',
        ),
        AdultOnly(
          child: Loadable<NoteTasteInfo>(
            controller: _c.info,
            builder: (context, info) => ListenableBuilder(
              listenable: _c,
              builder: (context, _) => Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _TastePanel(c: _c, info: info, onCheck: _check),
                  const SizedBox(height: 20),
                  KeyedSubtree(key: _resultKey, child: _ResultArea(c: _c, info: info, onRetry: _check)),
                  const SizedBox(height: 36),
                  _Categories(c: _c, info: info),
                  const SizedBox(height: 36),
                  _ProductBrowse(c: _c, info: info),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// 나의 맛 구조 — 슬라이더 · 향의 결 · 확인 버튼.
class _TastePanel extends StatelessWidget {
  const _TastePanel({required this.c, required this.info, required this.onCheck});
  final TasteController c;
  final NoteTasteInfo info;
  final VoidCallback onCheck;

  @override
  Widget build(BuildContext context) {
    final answer = c.answer;
    return NoteCard(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Expanded(child: Text('나의 맛 구조', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700))),
              TextButton.icon(
                onPressed: c.reset,
                icon: const Icon(Icons.restart_alt, size: 14),
                label: const Text('초기화', style: TextStyle(fontSize: 12)),
                style: TextButton.styleFrom(foregroundColor: AppColors.muted),
              ),
            ],
          ),
          for (final axis in info.axes)
            _TasteSlider(
              label: axis.label,
              min: 0,
              max: 5,
              value: answer.axis(axis.key),
              shown: '${answer.axis(axis.key)}',
              onChanged: (v) => c.setAxis(axis.key, v),
            ),
          _TasteSlider(
            label: '도수  낮게 ↔ 높게',
            min: 1,
            max: 5,
            value: answer.abv,
            shown: info.abvLabel(answer.abv),
            onChanged: (v) => c.setAxis('abv', v),
          ),
          const SizedBox(height: 8),
          const Text('향의 결', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          ChoiceChips(values: info.aromaTypes, selected: answer.aroma, onSelected: (v) => c.setAroma(v ?? '상관없음')),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: onCheck,
            icon: const Icon(Icons.auto_awesome, size: 16),
            label: const Text('나의 맛 구조 확인'),
          ),
          if (c.changed)
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text(
                '값이 바뀌었어요. 다시 확인해 보세요.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: AppColors.primary),
              ),
            ),
        ],
      ),
    );
  }
}

/// 얇은 선 슬라이더 한 줄: 양 끝 말(드라이 ↔ 달콤) · 현재 값 / 슬라이더
class _TasteSlider extends StatelessWidget {
  const _TasteSlider({
    required this.label,
    required this.min,
    required this.max,
    required this.value,
    required this.shown,
    required this.onChanged,
  });
  final String label;
  final int min;
  final int max;
  final int value;
  final String shown;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(child: Text(label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
              Text(shown, style: const TextStyle(fontSize: 14, color: AppColors.primary)),
            ],
          ),
          Slider(
            min: min.toDouble(),
            max: max.toDouble(),
            divisions: max - min,
            value: value.toDouble(),
            semanticFormatterCallback: (_) => '$label $shown',
            onChanged: (v) => onChanged(v.round()),
          ),
        ],
      ),
    );
  }
}

/// 결과 자리: 확인 전에는 술 사진 맛보기, 확인하면 1순위 술 하나.
class _ResultArea extends StatelessWidget {
  const _ResultArea({required this.c, required this.info, required this.onRetry});
  final TasteController c;
  final NoteTasteInfo info;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    if (c.checked == null) return _Teaser(info: info);
    if (c.resultLoading) return const LoadingView();
    final result = c.result;
    if (c.resultError != null || result == null) {
      return ErrorView(message: c.resultError ?? '정보를 불러오지 못했어요.', onRetry: onRetry);
    }
    if (result.drinks.isEmpty) return const EmptyView(message: '맞는 술을 찾지 못했어요.');
    return _ResultCard(result: result, answer: c.checked!, info: info);
  }
}

/// 확인 전 — 분류마다 사진이 있는 술 하나씩, 최대 여섯 장을 어둡게 깔고 안내 글.
class _Teaser extends StatelessWidget {
  const _Teaser({required this.info});
  final NoteTasteInfo info;

  @override
  Widget build(BuildContext context) {
    final drinks = [
      for (final category in info.categories) ...category.drinks.where((d) => d.photo != null).take(1),
    ].take(6).toList();
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        color: AppColors.basalt,
        child: Stack(
          children: [
            // 사진이 적어도 안내 글이 들어갈 높이는 늘 확보합니다.
            const SizedBox(height: 240, width: double.infinity),
            GridView.count(
              crossAxisCount: 3,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 1,
              crossAxisSpacing: 1,
              children: [for (final d in drinks) Opacity(opacity: 0.8, child: DrinkPhotoView(drink: d))],
            ),
            Positioned.fill(
              child: Container(
                color: AppColors.basalt.withValues(alpha: 0.6),
                padding: const EdgeInsets.all(24),
                child: const Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Eyebrow('Jeju Sool · 33'),
                    Text('나에게 맞는 제주 술은?', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Colors.white)),
                    SizedBox(height: 6),
                    Text(
                      '위에서 맛 구조를 고르고 [나의 맛 구조 확인]을 눌러 보세요.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 14, color: Colors.white70),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// [확인]을 누른 순간의 맛 구조로 가장 잘 맞는 술 딱 한 개를 사진과 함께 보여 줍니다.
class _ResultCard extends StatelessWidget {
  const _ResultCard({required this.result, required this.answer, required this.info});
  final NoteTasteResult result;
  final NoteTasteAnswer answer;
  final NoteTasteInfo info;

  @override
  Widget build(BuildContext context) {
    final drink = result.drinks.first; // 규칙대로 고른 1순위 — 가장 맞는 분류 안에서 도수가 가장 가까운 술
    final profile = result.category.profile ?? const {};
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Stack(
            children: [
              SizedBox(width: double.infinity, height: 320, child: DrinkPhotoView(drink: drink, showMissing: true, padding: 24)),
              Positioned(
                left: 14,
                top: 14,
                child: Container(
                  constraints: const BoxConstraints(maxWidth: 260),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(AppRadius.pill)),
                  child: Text(result.category.name, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: Colors.white)),
                ),
              ),
            ],
          ),
          const Divider(height: 1, color: AppColors.line),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Eyebrow('My Jeju Sool · 맛 구조 일치 ${result.categoryMatch}%'),
                Text(drink.name, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
                if (drink.maker != null) Text(drink.maker!, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                const SizedBox(height: 6),
                Text(introduceDrink(drink), style: const TextStyle(fontSize: 14, height: 1.6)),
                const SizedBox(height: 6),
                Wrap(
                  crossAxisAlignment: WrapCrossAlignment.end,
                  spacing: 10,
                  children: [
                    Text(abvText(drink.abv), style: const TextStyle(fontSize: 22, color: AppColors.primary)),
                    if (drink.abvFit != null)
                      Text(drink.abvFit!, style: TextStyle(fontSize: 14, color: _fitTone[drink.abvFit] ?? AppColors.muted)),
                  ],
                ),
                Text(result.category.like, style: const TextStyle(fontSize: 14, color: AppColors.muted)),
                if (drink.hasFacts) ...[
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                    decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(AppRadius.card)),
                    child: InfoRows(
                      labelWidth: 76,
                      rows: [
                        ('종류', drink.kind ?? '확인 필요'),
                        ('원재료', drink.ingredients ?? '확인 필요'),
                        ('용량 · 도수', '${drink.volume ?? '확인 필요'} · ${abvText(drink.abv)}'),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                InfoRows(
                  rows: [
                    for (final axis in info.axes) (axis.label, '${answer.axis(axis.key)} / ${profile[axis.key] ?? '-'}'),
                  ],
                ),
                const Text('내가 고른 값 / 이 술이 속한 분류의 맛 구조 (0~5)', style: TextStyle(fontSize: 11, color: AppColors.muted)),
                const SizedBox(height: 14),
                if (drink.photo != null)
                  LinkText(
                    '사진 · 정보: ${drink.photo!.credit} — 더술닷컴에서 ‘${drink.photo!.listedName}’ 보기',
                    url: drink.photo!.productUrl,
                    size: 11,
                  ),
                Text(result.drinkPhotoNote, style: const TextStyle(fontSize: 10, color: AppColors.muted)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 취향 분류 8가지 — 가로로 넘겨 보기.
class _Categories extends StatelessWidget {
  const _Categories({required this.c, required this.info});
  final TasteController c;
  final NoteTasteInfo info;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.only(bottom: 10),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.ink))),
          child: const Text('취향 분류 8가지 · 제주 술 33종', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
        ),
        const SizedBox(height: 4),
        const Text('옆으로 넘겨 보기 →', textAlign: TextAlign.right, style: TextStyle(fontSize: 12, color: AppColors.muted)),
        const SizedBox(height: 8),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var i = 0; i < info.categories.length; i++)
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: _CategoryCard(index: i, category: info.categories[i], onApply: c.applyCategory),
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Text('${info.drinkPhotoNote} ${info.note}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
      ],
    );
  }
}

class _CategoryCard extends StatelessWidget {
  const _CategoryCard({required this.index, required this.category, required this.onApply});
  final int index;
  final TasteCategory category;
  final ValueChanged<TasteCategory> onApply;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 280,
      child: Card(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              height: 130,
              child: Stack(
                children: [
                  Row(
                    children: [
                      for (final d in category.drinks.take(3)) Expanded(child: DrinkPhotoView(drink: d, padding: 6)),
                    ],
                  ),
                  Positioned(
                    left: 10,
                    top: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.9),
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                      ),
                      child: Text(twoDigits(index + 1), style: const TextStyle(fontSize: 12, color: AppColors.gold)),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(category.name, style: const TextStyle(fontWeight: FontWeight.w700, height: 1.3)),
                  const SizedBox(height: 4),
                  Text(category.like, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                  const SizedBox(height: 8),
                  for (final drink in category.drinks)
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 5),
                      decoration: const BoxDecoration(border: Border(top: BorderSide(color: AppColors.line))),
                      child: Row(
                        children: [
                          Expanded(child: Text(drink.name, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14))),
                          Text(
                            abvText(drink.abv),
                            style: TextStyle(
                              fontSize: 12,
                              color: drink.abv == null ? AppColors.primaryDark : AppColors.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 8),
                  if (category.profile != null)
                    OutlinedButton(
                      onPressed: () => onApply(category),
                      style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 8)),
                      child: const Text('이 맛 구조로 맞추기', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                    )
                  else
                    const Text(
                      '맛 정보 확인 중 · 추천 제외',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 12, color: AppColors.primaryDark),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 탐라아라길 제품 둘러보기 — 꽃 · 음식 · 상황 · 이야기 태그로 거르기.
class _ProductBrowse extends StatelessWidget {
  const _ProductBrowse({required this.c, required this.info});
  final TasteController c;
  final NoteTasteInfo info;

  @override
  Widget build(BuildContext context) {
    Widget chip(String label, ProductFilter? value) {
      final active = c.filter == value;
      return ChoiceChip(label: Text(label, style: chipLabel(active)), selected: active, onSelected: (_) => c.setFilter(value));
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SectionTitle('탐라아라길 제품 둘러보기'),
        const SizedBox(height: 10),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            chip('전체', null),
            for (final group in info.filters)
              for (final value in group.values) chip(value, ProductFilter(group.axis, value)),
          ],
        ),
        const SizedBox(height: 12),
        Loadable<List<NoteProductSummary>>(
          controller: c.products,
          empty: '등록된 제품이 없어요.',
          builder: (context, list) {
            final shown = filterProducts(list, c.filter);
            return shown.isEmpty ? const EmptyView(message: '이 태그의 제품이 없어요.') : ProductGrid(products: shown);
          },
        ),
      ],
    );
  }
}
