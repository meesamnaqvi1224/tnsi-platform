import Image from 'next/image';
import NextLink from 'next/link';
import { buttonVariants, Container, Eyebrow, Heading, Section, Stack, Text } from '@tnsi/ui';
import { FadeIn } from '@/components/utility/fade-in';
import { APP_SALES_DEFAULTS } from '@/content/app-sales-page';
import { APP_SALES_PATH } from '@/lib/app-sales-state';

/**
 * Home-page entry to the TNSI app sales page. The wording is the approved hero copy from the sales
 * page, so the two cannot drift apart. The screenshots are the same ones the sales page uses.
 */
export function AppSection() {
  const { eyebrow, heading, lead } = APP_SALES_DEFAULTS.hero;
  return (
    <Section
      spacing="xl"
      className="dark bg-background text-foreground py-(--space-4xl) sm:py-(--space-5xl)"
      aria-labelledby="app-heading"
    >
      <Container size="xl">
        <div className="grid items-center gap-(--space-3xl) lg:grid-cols-2">
          <FadeIn>
            <Stack gap="lg" className="max-w-xl">
              <Eyebrow className="text-muted-foreground">{eyebrow}</Eyebrow>
              <Heading
                as="h2"
                id="app-heading"
                size="xl"
                className="text-3xl sm:text-4xl lg:text-5xl"
              >
                {heading}
              </Heading>
              <Text tone="muted" size="lg" className="leading-relaxed">
                {lead}
              </Text>
              <div>
                <NextLink
                  href={APP_SALES_PATH}
                  className={buttonVariants({ variant: 'primary', size: 'lg' })}
                >
                  Explore the TNSI App
                </NextLink>
              </div>
            </Stack>
          </FadeIn>
          <FadeIn>
            <div className="flex justify-center gap-(--space-md)">
              <Image
                src="/images/app/app-home-blur.jpg"
                alt="The TNSI app home screen with the daily check-in, asking how you are feeling right now."
                width={722}
                height={1376}
                sizes="(min-width: 1024px) 220px, 40vw"
                className="border-border h-auto w-[44%] max-w-[14rem] rounded-[1.75rem] border shadow-2xl"
              />
              <Image
                src="/images/app/app-card-1.jpg"
                alt="A somatic practice card in the TNSI app: The Ground and Press Drop, with a woman standing at a kitchen counter."
                width={722}
                height={1376}
                sizes="(min-width: 1024px) 220px, 40vw"
                className="border-border mt-(--space-2xl) h-auto w-[44%] max-w-[14rem] rounded-[1.75rem] border shadow-2xl"
              />
            </div>
          </FadeIn>
        </div>
      </Container>
    </Section>
  );
}
