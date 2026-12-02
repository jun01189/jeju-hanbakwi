import 'package:flutter/material.dart';

import '../models/note_taste.dart';
import '../theme.dart';

/// 서버가 준 사진 주소를 앱에서 보여 줄 곳으로 바꿉니다.
/// - `/drinks/PR….jpg` 처럼 웹에 저장한 복사본이면 앱에 같이 넣은 `assets/drinks/PR….jpg`
/// - `https://…` 면 그대로(인터넷에서 불러옴)
/// 앱 안 사진이면 true 와 경로, 인터넷 사진이면 false 와 주소를 돌려줍니다.
(bool, String) resolvePhoto(String url) {
  if (url.startsWith('http://') || url.startsWith('https://')) return (false, url);
  final path = url.startsWith('/') ? url.substring(1) : url;
  return (true, 'assets/$path');
}

/// 술 사진 — 그 술 이름 · 도수와 맞는 더술닷컴 제품 사진만 씁니다. 없으면 다른 술 사진으로 대신하지 않고 '사진 없음'.
/// 병 사진은 비율이 제각각이라 잘라 내지 않고(contain) 흰 바탕에 통째로 보여 줍니다.
class DrinkPhotoView extends StatelessWidget {
  const DrinkPhotoView({super.key, required this.drink, this.showMissing = false, this.padding = 8});
  final NoteDrink drink;
  final bool showMissing; // 사진이 없는 이유(photo_missing)도 적을지
  final double padding;

  @override
  Widget build(BuildContext context) {
    final photo = drink.photo;
    if (photo == null) return _missing();
    final (isAsset, src) = resolvePhoto(photo.url);
    Widget error(BuildContext context, Object e, StackTrace? s) => _missing();
    return ColoredBox(
      color: Colors.white,
      child: Padding(
        padding: EdgeInsets.all(padding),
        child: Semantics(
          label: '${drink.name} 제품 사진',
          image: true,
          child: isAsset
              ? Image.asset(src, fit: BoxFit.contain, errorBuilder: error)
              : Image.network(src, fit: BoxFit.contain, errorBuilder: error),
        ),
      ),
    );
  }

  Widget _missing() {
    return ColoredBox(
      color: AppColors.sand,
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('사진 없음', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.muted)),
              if (showMissing && drink.photoMissing != null)
                Text(drink.photoMissing!, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: AppColors.muted)),
            ],
          ),
        ),
      ),
    );
  }
}
