import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../models/json.dart';
import '../note_rules.dart';
import '../theme.dart';

/// 주소를 바깥 앱(브라우저 · 지도 · 전화)으로 엽니다. 열지 못하면 앱이 죽지 않고 아래에 안내를 띄웁니다.
Future<void> openLink(BuildContext context, String url) async {
  final messenger = ScaffoldMessenger.maybeOf(context);
  var opened = false;
  try {
    opened = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
  } catch (_) {
    opened = false;
  }
  if (!opened) messenger?.showSnackBar(SnackBar(content: Text('열 수 없어요: $url')));
}

/// 밑줄 친 작은 링크 글자.
class LinkText extends StatelessWidget {
  const LinkText(this.text, {super.key, required this.url, this.size = 13, this.color = AppColors.secondary});
  final String text;
  final String url;
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () => openLink(context, url),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Text(
          text,
          style: TextStyle(fontSize: size, color: color, decoration: TextDecoration.underline, decorationColor: color),
        ),
      ),
    );
  }
}

/// 출처 한 줄. 주소가 있으면 누를 수 있습니다.
class SourceLink extends StatelessWidget {
  const SourceLink({super.key, required this.source});
  final NoteSource source;

  @override
  Widget build(BuildContext context) {
    final url = source.url;
    if (url == null) return Text('출처: ${source.label}', style: const TextStyle(fontSize: 12, color: AppColors.muted));
    return LinkText('출처: ${source.label}', url: url, size: 12);
  }
}

/// 네이버 · 카카오 · 구글 지도에서 [query] 를 찾는 버튼 세 개. 웹은 지도를 화면에 끼워 넣지만, 앱은 지도 앱으로 엽니다.
class MapLinks extends StatelessWidget {
  const MapLinks({super.key, required this.query, required this.label});
  final String query;
  final String label; // 화면 읽기 프로그램이 "○○ 네이버 지도에서 보기" 처럼 읽도록

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [
        for (final provider in MapProvider.values)
          Semantics(
            label: '$label ${mapProviderLabels[provider]}에서 보기',
            button: true,
            excludeSemantics: true,
            child: OutlinedButton.icon(
              onPressed: () => openLink(context, mapSearchUrl(provider, query)),
              icon: const Icon(Icons.map_outlined, size: 16),
              label: Text(mapProviderLabels[provider]!, style: const TextStyle(fontSize: 12)),
              style: OutlinedButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                visualDensity: VisualDensity.compact,
              ),
            ),
          ),
      ],
    );
  }
}
