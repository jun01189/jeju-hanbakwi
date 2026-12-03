// '내 위치로 찾기' 메뉴는 없앴습니다. 술 사기(판매처)는 '취향으로 찾기' 결과 아래로 옮겨, 예전 주소로 들어와도 그쪽으로 보냅니다.
import { redirect } from "next/navigation";

export default function WherePage() {
  redirect("/taste");
}
