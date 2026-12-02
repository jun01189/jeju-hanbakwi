// ② 맛 프로필 목록 — 꽃술 3종, 푸드페어링 4종. 웹의 app/products/page.tsx + ProductListView.tsx.
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/load_controller.dart';
import '../models/note_product.dart';
import '../widgets/adult.dart';
import '../widgets/note_page.dart';
import '../widgets/note_parts.dart';
import '../widgets/product_card.dart';
import '../widgets/state_views.dart';

class ProductsScreen extends StatefulWidget {
  const ProductsScreen({super.key});

  @override
  State<ProductsScreen> createState() => _ProductsScreenState();
}

class _ProductsScreenState extends State<ProductsScreen> {
  late final LoadController<List<NoteProductSummary>> _products = LoadController(AppScope.of(context).api.getNoteProducts)
    ..load();

  @override
  void dispose() {
    _products.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return NotePage(
      children: [
        const PageIntro(
          title: '맛 프로필',
          body: '와인 테이스팅 노트처럼 맛을 미리 알아보고, 술에 담긴 제주 이야기를 함께 읽어 보세요. '
              '도수 · 원료 · 맛 수치는 기업이 확인해 준 값만 적습니다.',
        ),
        AdultOnly(
          child: Loadable<List<NoteProductSummary>>(
            controller: _products,
            empty: '등록된 제품이 없어요.',
            builder: (context, products) => Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final series in const ['꽃술', '푸드페어링']) ...[
                  SectionTitle('$series ${products.where((p) => p.series == series).length}종', size: 18),
                  const SizedBox(height: 10),
                  ProductGrid(products: products.where((p) => p.series == series).toList()),
                  const SizedBox(height: 28),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
