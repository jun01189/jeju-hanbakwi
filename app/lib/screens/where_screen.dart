// ③ 어디서 사나요 — 기획안 3장. 판매처 · 지도 · 선물 꾸러미. 웹의 WhereView.tsx. 자료는 서버(GET /note/shops).
// 기업이 준 공식 판매처만 '공식'으로 올리고, 아직 없으면 "판매처 정보 준비 중"으로 둡니다.
// 참고 구매처는 탐라아라길 판매처가 아니라는 것을 분명히 적고 출처와 확인일을 함께 보여 줍니다.
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/shops_controller.dart';
import '../models/note_place.dart';
import '../theme.dart';
import '../widgets/adult.dart';
import '../widgets/links.dart';
import '../widgets/note_page.dart';
import '../widgets/note_parts.dart';
import '../widgets/state_views.dart';

class WhereScreen extends StatefulWidget {
  const WhereScreen({super.key});

  @override
  State<WhereScreen> createState() => _WhereScreenState();
}

class _WhereScreenState extends State<WhereScreen> {
  late final ShopsController _c = ShopsController(api: AppScope.of(context).api)..load();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return NotePage(
      children: [
        const PageIntro(title: '어디서 사나요', body: '“제주 술을 어디서 살 수 있지?” 여행 동선 위에서 구매처를 찾아보세요.'),
        AdultOnly(
          child: Loadable<NoteShops>(
            controller: _c.shops,
            builder: (context, data) => ListenableBuilder(
              listenable: _c,
              builder: (context, _) => Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _Official(data: data),
                  const SizedBox(height: 24),
                  _Gift(data: data),
                  const SizedBox(height: 24),
                  _Reference(c: _c, data: data),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _Official extends StatelessWidget {
  const _Official({required this.data});
  final NoteShops data;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SectionTitle('탐라아라길 공식 판매처', size: 18),
        const SizedBox(height: 10),
        if (data.official.isEmpty)
          InfoBox(text: data.officialStatus, outlined: true)
        else
          for (final shop in data.official)
            Padding(padding: const EdgeInsets.only(bottom: 8), child: NoteCard(child: Text(shop.name))),
        const SizedBox(height: 8),
        InfoBox(text: data.onlineNotice, icon: Icons.verified_user_outlined, iconColor: AppColors.secondary),
      ],
    );
  }
}

class _Gift extends StatelessWidget {
  const _Gift({required this.data});
  final NoteShops data;

  @override
  Widget build(BuildContext context) {
    return NoteCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.card_giftcard, color: AppColors.primary, size: 20),
              const SizedBox(width: 8),
              Expanded(child: Text(data.giftTitle, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700))),
            ],
          ),
          const SizedBox(height: 8),
          Text(data.giftBody, style: const TextStyle(fontSize: 14, height: 1.6)),
          const SizedBox(height: 8),
          InfoRows(rows: [('구성', data.giftItems?.join(', ')), ('가격', data.giftPrice)]),
        ],
      ),
    );
  }
}

class _Reference extends StatelessWidget {
  const _Reference({required this.c, required this.data});
  final ShopsController c;
  final NoteShops data;

  @override
  Widget build(BuildContext context) {
    final shown = c.shown;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SectionTitle('참고: 제주 전통주 구매처', size: 18),
        const SizedBox(height: 4),
        Text(data.referenceNote, style: const TextStyle(fontSize: 14, color: AppColors.primaryDark)),
        const SizedBox(height: 12),
        const Text('지역', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.muted)),
        const SizedBox(height: 6),
        ChoiceChips(values: data.regions, selected: c.region, onSelected: c.setRegion, allLabel: '전체'),
        const SizedBox(height: 10),
        const Text('유형', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.muted)),
        const SizedBox(height: 6),
        ChoiceChips(values: data.types, selected: c.type, onSelected: c.setType, allLabel: '전체'),
        const SizedBox(height: 14),
        if (shown.isEmpty)
          const EmptyView(message: '이 조건에 맞는 구매처 정보가 아직 없어요.')
        else
          for (final shop in shown) Padding(padding: const EdgeInsets.only(bottom: 12), child: _ShopCard(shop: shop)),
      ],
    );
  }
}

class _ShopCard extends StatelessWidget {
  const _ShopCard({required this.shop});
  final NoteShop shop;

  @override
  Widget build(BuildContext context) {
    const muted = TextStyle(fontSize: 14, color: AppColors.muted);
    return NoteCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('${shop.region} · ${shop.type}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
          Text(shop.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(Icons.place_outlined, size: 16, color: AppColors.muted),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  shop.address ?? '주소 확인 필요',
                  style: TextStyle(fontSize: 14, color: shop.address == null ? AppColors.primaryDark : AppColors.ink),
                ),
              ),
            ],
          ),
          if (shop.phone != null)
            Row(
              children: [
                const Icon(Icons.phone_outlined, size: 16, color: AppColors.muted),
                const SizedBox(width: 4),
                LinkText(shop.phone!, url: 'tel:${shop.phone}', size: 14, color: AppColors.ink),
              ],
            ),
          Text('운영시간: ${shop.hours ?? '방문 전 확인'}', style: muted),
          Text('취급: ${shop.items ?? '확인 필요'}', style: muted),
          Text('정보 확인: ${shop.checkedAt ?? '확인 필요'}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
          const SizedBox(height: 10),
          MapLinks(query: shop.mapQuery, label: shop.name),
          const SizedBox(height: 4),
          SourceLink(source: shop.source),
        ],
      ),
    );
  }
}

