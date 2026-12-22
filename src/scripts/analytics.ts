/** 방문과 문의 클릭을 GA4에 남긴다. 문자·메일 링크에는 손님이 채팅에 적은 질문이 담겨 있어서, 링크 주소는 보내지 않고 눌렀다는 사실만 보낸다. */
import { gaId } from '../site';
declare global { interface Window { dataLayer: unknown[] } }

window.dataLayer ||= [];
function gtag(..._args: unknown[]) {
  window.dataLayer.push(arguments);  // gtag는 배열이 아니라 arguments 객체를 읽는다.
}
gtag('js', new Date());
// 광고에 쓰지 않는다. 첫 전송부터 적용되도록 config보다 먼저 선언한다.
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
gtag('set', 'allow_google_signals', false);
gtag('set', 'allow_ad_personalization_signals', false);
gtag('config', gaId, {
  cookie_expires: 60 * 60 * 24 * 425,  // 처리방침에 적은 14개월
});

// 개발 중이거나 미리보기에서 본 것은 통계에 넣지 않는다.
if (location.hostname === new URL(import.meta.env.SITE).hostname) {
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
  document.head.append(script);
}

const links = [
  ['[data-ask]', 'inquiry_click'],      // 도입 문의하기 버튼
  ['.open-chat', 'kakao_click'],        // 채팅 안의 오픈채팅
  ['[href^="sms:"]', 'sms_click'],
  ['[href^="mailto:"]', 'email_click'],
  ['[href^="tel:"]', 'phone_click'],
];
addEventListener('click', (e) => {
  const link = (e.target as Element).closest('a');
  // 계정 삭제 요청 메일은 문의가 아니다.
  if (!link || location.pathname.startsWith('/delete-account')) return;
  const found = links.find(([selector]) => link.matches(selector));
  if (found) gtag('event', found[1]);
}, { capture: true });
addEventListener('chat', (e) => { if ((e as CustomEvent<boolean>).detail) gtag('event', 'chat_open'); });
