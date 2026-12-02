import 'package:flutter/material.dart';

import '../models/note_product.dart';
import '../screens/product_detail_screen.dart';
import '../theme.dart';
import 'note_parts.dart';

/// 제품 카드 한 장 — 이름, 한 줄 시, 태그. 누르면 맛 프로필 상세로 갑니다.
class ProductCard extends StatelessWidget {
  const ProductCard({super.key, required this.product});
  final NoteProductSummary product;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: () => ProductDetailScreen.open(context, product.id),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(product.series, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.secondary)),
              const SizedBox(height: 4),
              Text(product.name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Text('“${product.poem}”', style: const TextStyle(fontSize: 14, fontStyle: FontStyle.italic, color: AppColors.muted)),
              const SizedBox(height: 10),
              Wrap(spacing: 4, runSpacing: 4, children: [for (final tag in product.tags.all) TagPill(tag)]),
            ],
          ),
        ),
      ),
    );
  }
}

/// 제품 카드 여러 장. 넓은 화면에서는 두 줄로 놓습니다.
class ProductGrid extends StatelessWidget {
  const ProductGrid({super.key, required this.products});
  final List<NoteProductSummary> products;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final columns = constraints.maxWidth >= 600 ? 2 : 1;
        final width = (constraints.maxWidth - (columns - 1) * 12) / columns;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [for (final p in products) SizedBox(width: width, child: ProductCard(product: p))],
        );
      },
    );
  }
}
