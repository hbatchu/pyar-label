import { baseEmail, heading, paragraph, button, esc, siteUrl, label, C, FONT_SANS, FONT_SERIF } from './base';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../brand';
import { CONSOLATION_AMOUNT, CONSOLATION_CODE, GIVEAWAY_HASHTAG, closingDateLabel, monthLabel } from '../giveaway';

const firstName = (name: string) => esc(name.trim().split(/\s+/)[0] || 'there');

function badge(text: string, bg: string = C.goldSoft, fg: string = C.maroon) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 18px;">
    <tr><td style="padding:6px 14px;border-radius:999px;background:${bg};font-family:${FONT_SANS};font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${fg};">${text}</td></tr>
  </table>`;
}

function infoBox(html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ivory};border-radius:6px;margin:0 0 24px;">
    <tr><td style="padding:16px 20px;font-family:${FONT_SANS};font-size:14px;line-height:1.65;color:${C.inkSoft};">${html}</td></tr>
  </table>`;
}

function couponBlock() {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:4px auto 10px;">
    <tr>
      <td style="padding:18px 30px;background:${C.ivory};border:2px dashed ${C.gold};border-radius:8px;text-align:center;">
        <div style="font-family:${FONT_SANS};font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${C.muted};">Your code</div>
        <div style="margin-top:6px;font-family:'Courier New',Courier,monospace;font-size:28px;font-weight:700;letter-spacing:4px;color:${C.maroon};">${CONSOLATION_CODE}</div>
        <div style="margin-top:6px;font-family:${FONT_SERIF};font-size:18px;color:${C.ink};">₹${CONSOLATION_AMOUNT} off your next order</div>
      </td>
    </tr>
  </table>`;
}

/** Sent right after someone enters. */
export function renderGiveawayEntryEmail(opts: { name: string; month: string; prize: string }): string {
  const month = monthLabel(opts.month);
  return baseEmail({
    preheader: `Your ${month} ${GIVEAWAY_HASHTAG} entry is in. Winners are announced after ${closingDateLabel(opts.month)}.`,
    reason: `You received this email because you entered the ${GIVEAWAY_HASHTAG} photo contest on our website.`,
    body: `
      <div style="text-align:center;">
        ${badge('Entry received')}
        ${heading(`You're in, ${firstName(opts.name)}!`)}
        ${paragraph(`Thank you for entering the <strong style="color:${C.ink};">${esc(month)} ${GIVEAWAY_HASHTAG}</strong> photo contest. We can't wait to see your look.`, 'text-align:center;')}
      </div>
      ${infoBox(`
        ${label('This month’s prize')}
        <div style="font-family:${FONT_SERIF};font-size:18px;color:${C.ink};margin-bottom:14px;">${esc(opts.prize)}</div>
        ${label('What happens next')}
        1. Our team reviews your photo — approved looks appear in the gallery on our website.<br>
        2. Entries close on <strong style="color:${C.ink};">${esc(closingDateLabel(opts.month))}</strong>.<br>
        3. Keep following <a href="${esc(INSTAGRAM_URL)}" style="color:${C.maroon};font-weight:700;text-decoration:none;">@${INSTAGRAM_HANDLE}</a> — we check before announcing winners.<br>
        4. We pick the most stylish, creative look and email every entrant with the results — and
        <strong style="color:${C.ink};">everyone who entered gets ₹${CONSOLATION_AMOUNT} off</strong> as a thank-you.
      `)}
      ${paragraph(`Posting on Instagram too? Tag <a href="${esc(INSTAGRAM_URL)}" style="color:${C.maroon};font-weight:700;text-decoration:none;">@${INSTAGRAM_HANDLE}</a> and use <strong style="color:${C.ink};">${GIVEAWAY_HASHTAG}</strong> so we can share your look.`, 'text-align:center;')}
      <div style="padding:8px 0 4px;">${button(siteUrl('/giveaway'), 'See the gallery')}</div>`,
  });
}

/** Sent to winners when results are announced. */
export function renderGiveawayWinnerEmail(opts: { name: string; month: string; prize: string }): string {
  const month = monthLabel(opts.month);
  return baseEmail({
    preheader: `Congratulations — your look won the ${month} ${GIVEAWAY_HASHTAG} contest!`,
    reason: `You received this email because you entered the ${GIVEAWAY_HASHTAG} photo contest on our website.`,
    body: `
      <div style="text-align:center;">
        ${badge('Winner', C.maroon, C.ivory)}
        ${heading(`Congratulations, ${firstName(opts.name)}!`)}
        ${paragraph(`Your look won the <strong style="color:${C.ink};">${esc(month)} ${GIVEAWAY_HASHTAG}</strong> photo contest. Thank you for styling PYAR so beautifully.`, 'text-align:center;')}
      </div>
      ${infoBox(`
        ${label('Your prize')}
        <div style="font-family:${FONT_SERIF};font-size:20px;color:${C.ink};margin-bottom:14px;">${esc(opts.prize)}</div>
        ${label('How to claim it')}
        Reply to this email (or message us on WhatsApp) within <strong style="color:${C.ink};">7 days</strong> with your
        delivery address and phone number, and we'll arrange your prize.
      `)}
      <div style="padding:8px 0 4px;">${button(siteUrl('/giveaway'), 'See the winning looks')}</div>`,
  });
}

/** Sent to every other entrant when results are announced. */
export function renderGiveawayThankYouEmail(opts: { name: string; month: string }): string {
  const month = monthLabel(opts.month);
  return baseEmail({
    preheader: `Thank you for entering ${GIVEAWAY_HASHTAG} — here's ₹${CONSOLATION_AMOUNT} off your next PYAR order.`,
    reason: `You received this email because you entered the ${GIVEAWAY_HASHTAG} photo contest on our website.`,
    body: `
      <div style="text-align:center;">
        ${badge('A thank-you gift')}
        ${heading(`Thank you, ${firstName(opts.name)}`)}
        ${paragraph(`The ${esc(month)} ${GIVEAWAY_HASHTAG} results are in. Your look didn't win this time, but we loved seeing it — so here's a little something for taking part.`, 'text-align:center;')}
      </div>
      ${couponBlock()}
      <p style="margin:0 0 24px;text-align:center;font-family:${FONT_SANS};font-size:13px;color:${C.muted};">
        Enter the code at checkout. One use per customer; sign in to your PYAR account to apply it.
      </p>
      <div style="padding:0 0 20px;">${button(siteUrl('/collections/new-arrivals'), 'Shop new arrivals')}</div>
      ${paragraph(`A new contest starts every month — <a href="${esc(siteUrl('/giveaway'))}" style="color:${C.maroon};">enter again</a> with your next PYAR look, and follow <a href="${esc(INSTAGRAM_URL)}" style="color:${C.maroon};">@${INSTAGRAM_HANDLE}</a> for new arrivals.`, 'text-align:center;')}`,
  });
}
