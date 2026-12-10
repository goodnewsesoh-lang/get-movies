import LegalPage, { Section } from '../components/LegalPage.jsx';
import { SITE_NAME, SUPPORT_EMAIL } from '../lib/siteInfo.js';

const PRIVACY_UPDATED = 'November 15, 2026';

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated={PRIVACY_UPDATED}>
      <Section heading="Who we are">
        <p>
          {SITE_NAME} is a movie and TV recommendation website. You can reach us at{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-violet-bright">{SUPPORT_EMAIL}</a>.
        </p>
      </Section>

      <Section heading="What we collect">
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Recommendations you send.</strong> If you submit a recommendation, we store the name you enter
            (optional) and your message. It only appears on the site after we approve it, so please don't include
            personal details.
          </li>
          <li>
            <strong>Messages through the contact form.</strong> We store your name, email address and message in our
            database. Only the site owner can read them, and we use them only to reply to you.
          </li>
          <li>
            <strong>Email or WhatsApp.</strong> If you contact us by email or WhatsApp, we keep your message and contact
            details only to reply to you.
          </li>
          <li>
            <strong>Approximate country.</strong> When you open a title page, our hosting provider tells our server your
            approximate country, worked out from your IP address, so we can show streaming options for where you live.
            We use it only to answer that request and we don't store it.
          </li>
          <li>
            <strong>Movie Finder searches.</strong> When you describe a movie in Movie Finder, we store the text you typed
            and a scrambled (hashed) version of your IP address, only to limit spam. The text may appear in the "recent
            searches" list for other visitors, so please don't type personal details.
          </li>
          <li>
            <strong>Visit statistics.</strong> We count visits to understand how many people use the site. For each page
            you open we record the page, the website you came from, your device type (phone, tablet or computer), your
            approximate country, and a random ID stored in your browser. We also record what you type into the search
            box and how many results it found. We don't record your name or email, and the random ID can't identify you.
            We also keep a scrambled (hashed) version of your IP address, only to stop spam. We don't count visits when
            your browser sends a "Do Not Track" signal.
          </li>
          <li>
            <strong>Technical logs.</strong> Our hosting and database providers may record your IP address, browser type
            and the pages you request as part of normal operation and security.
          </li>
        </ul>
        <p>We don't ask visitors to create accounts, and we never collect payment details.</p>
      </Section>

      <Section heading="Third-party services">
        <ul className="list-disc pl-5 space-y-1">
          <li>Our website is hosted by Vercel, and our database and image storage are provided by Supabase.</li>
          <li>
            Movie information, posters and cast photos come from TMDB. Your browser loads these images directly from
            TMDB's servers, so TMDB can see your IP address and device information.
          </li>
          <li>
            "Where to Watch" information comes from TMDB, with streaming availability data provided by JustWatch. Our
            server fetches the list, and your browser loads the small streaming service logos from TMDB's servers.
          </li>
          <li>
            Trailers are played through YouTube or Vimeo. When you press play, those services may set their own cookies.
          </li>
        </ul>
        <p>These providers have their own privacy policies.</p>
      </Section>

      <Section heading="Cookies and local storage">
        <p>
          We don't use cookies to track visitors. Your browser's local storage keeps a random visitor ID for our visit
          statistics, and remembers when you last sent a message or recommendation, to limit spam. The admin area, which is for the site owner only, saves a login session in
          the browser. The third-party services above may set their own cookies.
        </p>
      </Section>

      <Section heading="Ads and analytics">
        <p>
          We do not currently show advertising. We run our own simple visit statistics, described above, and we do not
          use third-party analytics tools. If that changes, we will update this page first and ask for your consent
          where the law requires it.
        </p>
      </Section>

      <Section heading="How long we keep information">
        <p>
          Approved recommendations stay on the site until we remove them. Messages are kept only as long as we need them
          to reply, and are then deleted. Movie Finder searches are deleted automatically after about 3 months, and visit
          statistics after about 2 months. You can ask us to delete
          anything you sent us.
        </p>
      </Section>

      <Section heading="Children">
        <p>
          {SITE_NAME} is not aimed at children under 13, and we do not knowingly collect personal information from them.
        </p>
      </Section>

      <Section heading="Your choices">
        <p>
          To see, correct or delete information you sent us, email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="text-violet-bright">{SUPPORT_EMAIL}</a>.
        </p>
      </Section>

      <Section heading="Changes to this policy">
        <p>We may update this policy as the site grows. The date at the top shows when it last changed.</p>
      </Section>
    </LegalPage>
  );
}
