// ⑤ 취향에 맞는 양조장 여행 추천 — 기획안 5장. 웹의 TripView.tsx. 여행 취향 3문항 → 코스 추천(서버 POST /note/trip).
// 저장한 코스를 누르면 그 코스를 다시 엽니다(GET /note/courses/{id}).
import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/load_controller.dart';
import '../controllers/trip_controller.dart';
import '../models/note_trip.dart';
import '../theme.dart';
import '../widgets/course_card.dart';
import '../widgets/links.dart';
import '../widgets/note_page.dart';
import '../widgets/note_parts.dart';
import '../widgets/state_views.dart';

class TripScreen extends StatefulWidget {
  const TripScreen({super.key});

  @override
  State<TripScreen> createState() => _TripScreenState();
}

class _TripScreenState extends State<TripScreen> with AutomaticKeepAliveClientMixin {
  late final TripController _c = TripController(api: AppScope.of(context).api)..load();

  @override
  bool get wantKeepAlive => true;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final store = AppScope.of(context).store;
    return NotePage(
      children: [
        const PageIntro(
          title: '양조장 여행',
          body: '양조장 방문을 제주 여행 코스 속 한 장면으로. 여행 취향 세 가지를 고르면 제주 이야기가 담긴 코스를 추천해 드려요.',
        ),
        Loadable<NoteTripInfo>(
          controller: _c.info,
          builder: (context, info) => ListenableBuilder(
            listenable: _c,
            builder: (context, _) => _Questions(c: _c, info: info),
          ),
        ),
        ListenableBuilder(listenable: _c, builder: (context, _) => _Result(c: _c)),
        ListenableBuilder(
          listenable: store,
          builder: (context, _) {
            final saved = store.savedCourses;
            if (saved.isEmpty) return const SizedBox.shrink();
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SectionTitle('저장한 코스', size: 18),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final c in saved)
                      ActionChip(
                        label: Text(c.season != null ? '${c.title} · ${c.season}' : c.title, style: chipLabel(false)),
                        onPressed: () => SavedCourseScreen.open(context, c),
                      ),
                  ],
                ),
              ],
            );
          },
        ),
      ],
    );
  }
}

class _Questions extends StatelessWidget {
  const _Questions({required this.c, required this.info});
  final TripController c;
  final NoteTripInfo info;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        InfoBox(text: info.notice, icon: Icons.directions_bus_outlined, iconColor: AppColors.secondary),
        const SizedBox(height: 12),
        NoteCard(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < info.questions.length; i++) ...[
                Text('${i + 1}. ${info.questions[i].question}', style: const TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final option in info.questions[i].options)
                      ChoiceChip(
                        label: Text(option.text, style: chipLabel(c.answer[info.questions[i].key] == option.label)),
                        selected: c.answer[info.questions[i].key] == option.label,
                        onSelected: (_) => c.choose(info.questions[i].key, option.label),
                      ),
                  ],
                ),
                const SizedBox(height: 18),
              ],
              Align(
                alignment: Alignment.centerLeft,
                child: FilledButton(onPressed: c.done ? c.submit : null, child: const Text('코스 추천받기')),
              ),
            ],
          ),
        ),
        const SizedBox(height: 4),
        SourceLink(source: info.source),
      ],
    );
  }
}

class _Result extends StatelessWidget {
  const _Result({required this.c});
  final TripController c;

  @override
  Widget build(BuildContext context) {
    if (c.resultLoading) return const LoadingView();
    if (c.resultError != null) return ErrorView(message: c.resultError!, onRetry: c.submit);
    final result = c.result;
    if (result == null) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SectionTitle('추천 코스', size: 18),
        if (result.tip.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(result.tip, style: const TextStyle(fontSize: 14, color: AppColors.secondary)),
          ),
        const SizedBox(height: 10),
        CourseCard(course: result.best, season: c.season, highlight: true),
        const SizedBox(height: 12),
        if (result.others.isNotEmpty)
          Card(
            child: ExpansionTile(
              title: Text('다른 코스 ${result.others.length}개 보기', style: const TextStyle(fontWeight: FontWeight.w700)),
              shape: const Border(),
              childrenPadding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              children: [
                for (final course in result.others)
                  Padding(padding: const EdgeInsets.only(bottom: 12), child: CourseCard(course: course, season: c.season)),
              ],
            ),
          ),
      ],
    );
  }
}

/// 저장한 코스 하나를 다시 여는 화면(웹의 /trip?course=…&season=… 공유 주소와 같은 역할).
class SavedCourseScreen extends StatefulWidget {
  const SavedCourseScreen({super.key, required this.saved});
  final SavedCourse saved;

  static Future<void> open(BuildContext context, SavedCourse saved) =>
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => SavedCourseScreen(saved: saved)));

  @override
  State<SavedCourseScreen> createState() => _SavedCourseScreenState();
}

class _SavedCourseScreenState extends State<SavedCourseScreen> {
  late final LoadController<NoteCourse> _course = LoadController(
    () => AppScope.of(context).api.getNoteCourse(widget.saved.id, season: widget.saved.season),
  )..load();

  @override
  void dispose() {
    _course.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('저장한 코스')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
        child: CenteredBody(
          child: Loadable<NoteCourse>(
            controller: _course,
            builder: (context, course) => CourseCard(course: course, season: widget.saved.season, highlight: true),
          ),
        ),
      ),
    );
  }
}
