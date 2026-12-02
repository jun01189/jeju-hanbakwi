// ② 제품별 상세 맛 프로필 — 기획안 2장의 ①~⑧ 블록. 제품 1종 = 1화면. 웹의 ProductDetailView.tsx.
// 기업 확인 전인 칸은 '[기업 확인 중]'으로 보여 주고, 값을 짐작해 채우지 않습니다.
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/load_controller.dart';
import '../format.dart';
import '../models/note_product.dart';
import '../theme.dart';
import '../widgets/adult.dart';
import '../widgets/note_parts.dart';
import '../widgets/state_views.dart';
import '../widgets/taste_radar.dart';

class ProductDetailScreen extends StatefulWidget {
  const ProductDetailScreen({super.key, required this.id});
  final String id;

  /// 제품 카드를 누르면 이 화면을 엽니다.
  static Future<void> open(BuildContext context, String id) =>
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => ProductDetailScreen(id: id)));

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  late final LoadController<NoteProductDetail> _product = LoadController(
    () => AppScope.of(context).api.getNoteProduct(widget.id),
  )..load();

  @override
  void dispose() {
    _product.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('제품 맛 프로필')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
        child: CenteredBody(
          child: AdultOnly(
            child: Loadable<NoteProductDetail>(controller: _product, builder: (context, p) => _Detail(p: p)),
          ),
        ),
      ),
    );
  }
}

class _Detail extends StatelessWidget {
  const _Detail({required this.p});
  final NoteProductDetail p;

  @override
  Widget build(BuildContext context) {
    const gap = SizedBox(height: 14);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(p.summary.series, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.secondary)),
        Text(p.summary.name, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
        gap,
        _Block(no: '①', title: '한 줄 시', source: '창작', child: Text('“${p.summary.poem}”', style: const TextStyle(fontSize: 17, fontStyle: FontStyle.italic, height: 1.5))),
        gap,
        _Block(
          no: '②',
          title: '기본 정보',
          source: '기업 확인 필수',
          child: InfoRows(
            rows: [
              ('제품명', p.summary.name),
              ('주종', p.kind),
              ('도수', p.abv),
              ('원료', p.ingredients),
              ('원료 산지', p.origin),
              ('용량', p.volume),
            ],
          ),
        ),
        gap,
        _Block(no: '③', title: '맛 프로필', source: '기업 제공 값 사용', child: TasteRadar(taste: p.taste)),
        gap,
        _Block(
          no: '④',
          title: '향 노트',
          source: '기업 설명 기반',
          child: InfoRows(rows: [('첫 향', p.noteFirst), ('입안', p.notePalate), ('마무리', p.noteFinish)]),
        ),
        gap,
        _Block(no: '⑤', title: '어울리는 제주 음식', source: '기업 확인', child: InfoRows(rows: [('푸드페어링', p.pairing)])),
        gap,
        _Block(no: '⑥', title: '제주 이야기', source: '창작 + 공식 자료', child: Text(p.story, style: const TextStyle(fontSize: 14, height: 1.6))),
        gap,
        _Block(
          no: '⑦',
          title: '즐기는 방법',
          source: '기업 확인',
          child: InfoRows(rows: [('권장 온도', p.temperature), ('잔', p.glass), ('보관법', p.storage)]),
        ),
        gap,
        const _Block(
          no: '⑧',
          title: '책임 음주 안내',
          source: '고정',
          child: Text(
            '지나친 음주는 건강을 해칩니다. 음주 후에는 운전하지 마세요. 술 정보는 만 19세 이상 성인을 위한 안내입니다.',
            style: TextStyle(fontSize: 14, height: 1.6),
          ),
        ),
        gap,
        Text(
          '정보 출처: 탐라아라길 농업회사법인(주) 제공 · 확인일 ${orPending(p.checkedAt)}',
          style: const TextStyle(fontSize: 12, color: AppColors.muted),
        ),
      ],
    );
  }
}

/// 번호 · 제목 · 출처 표시가 붙은 흰 상자 하나.
class _Block extends StatelessWidget {
  const _Block({required this.no, required this.title, required this.source, required this.child});
  final String no;
  final String title;
  final String source;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return NoteCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text.rich(
                  TextSpan(
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                    children: [
                      TextSpan(text: no, style: const TextStyle(color: AppColors.primary)),
                      TextSpan(text: ' $title'),
                    ],
                  ),
                ),
              ),
              TagPill(source),
            ],
          ),
          const SizedBox(height: 10),
          child,
        ],
      ),
    );
  }
}
