import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

interface Props {
  content: string;
  className?: string;
}

/**
 * Renders markdown with XSS protection via rehype-sanitize
 */
export function MarkdownRenderer({ content, className }: Props) {
  // Memoize to prevent re-rendering on every parent render
  const sanitizedContent = useMemo(() => content, [content]);

  // Custom sanitization schema (allow only safe HTML)
  const sanitizeSchema = useMemo(
    () => ({
      ...defaultSchema,
      attributes: {
        ...defaultSchema.attributes,
        // Allow class names for syntax highlighting
        code: [...(defaultSchema.attributes?.code || []), 'className'],
      },
      // Disallow potentially dangerous tags
      tagNames: defaultSchema.tagNames?.filter(
        (tag) => !['iframe', 'object', 'embed', 'script'].includes(tag),
      ),
    }),
    [],
  );

  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, sanitizeSchema]]}
      >
        {sanitizedContent}
      </ReactMarkdown>
    </div>
  );
}
