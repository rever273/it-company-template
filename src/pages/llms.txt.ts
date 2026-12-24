import type { APIRoute } from 'astro';
import { cases, offices, services, site } from '@/data/site';
import { url } from '@/lib/url';

export const GET: APIRoute = ({ site: origin }) => {
  const link = (label: string, path: string, about: string) =>
    `- [${label}](${new URL(url(path), origin)}): ${about}`;
  const { address } = site;

  const text = `# ${site.name}

> ${site.description} The company, its people, clients and figures are invented: this site is a website template.

${site.tagline}. ${site.name} covers eight service areas and has offices in ${offices.map((office) => office.city).join(', ')}.

## Pages

${[
  link('Home', '/', 'What the company does, selected work, delivery figures and an enquiry form'),
  link('Services', '/services/', 'All eight services in detail'),
  link('Work', '/work/', 'Four case studies, three for clients and one own product'),
  link('About', '/about/', 'Company history, offices and sectors'),
  link('Contact', '/contact/', 'Phone, email, addresses, map and a demonstration form that sends nothing'),
  link('Privacy', '/privacy/', 'What the site stores in the browser'),
].join('\n')}

## Services

${services.map((service) => link(service.title, `/services/#${service.slug}`, service.summary)).join('\n')}

## Case studies

${cases.map((study) => link(study.name, `/work/${study.slug}/`, `${study.headline}. ${study.summary}`)).join('\n')}

## Contact

- Phone: ${site.phone.label}
- Email: ${site.email.label}
- Head office: ${address.street}, ${address.city} ${address.state} ${address.postcode}, ${address.country}
- Hours: ${site.hours}

These contact details are fictional and reach nobody.

## Optional

${link('Sitemap', '/sitemap-index.xml', 'Every page in XML')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
