import { Box, Link, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { NextLink } from "@/components/ui/next-link";
import type { CategoryContent } from "@/lib/tools/category-content";

interface CategoryGuideProps {
  /** The category's name in lower case reads naturally inside a sentence, such as "text tools". */
  categoryName: string;
  content: CategoryContent;
}

/**
 * The words under a category's tools: what the tools are for and answers to common questions.
 * Plain, visible text, so readers get help choosing a tool and search engines get real content.
 */
export function CategoryGuide({ categoryName, content }: CategoryGuideProps): ReactNode {
  return (
    <Stack sx={{ gap: { xs: 4, md: 5 }, maxWidth: 820 }}>
      <Box aria-labelledby="category-about-heading" component="section">
        <Typography component="h2" id="category-about-heading" variant="h4">
          About these {categoryName}
        </Typography>
        {content.about.map((paragraph) => (
          <Typography key={paragraph} sx={{ lineHeight: 1.7, mt: 2 }}>
            {paragraph}
          </Typography>
        ))}
        {content.seeAlso ? (
          <Typography sx={{ lineHeight: 1.7, mt: 2 }}>
            See also:{" "}
            <Link component={NextLink} href={content.seeAlso.href}>
              {content.seeAlso.label}
            </Link>
          </Typography>
        ) : null}
      </Box>
      <Box aria-labelledby="category-faq-heading" component="section">
        <Typography component="h2" id="category-faq-heading" variant="h4">
          Questions about {categoryName}
        </Typography>
        <Box sx={{ mt: 2.5 }}>
          <FaqAccordion items={content.faqs.map((faq, index) => ({ ...faq, id: `category-faq-${index + 1}` }))} />
        </Box>
      </Box>
    </Stack>
  );
}
