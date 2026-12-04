import Image from "next/image";
import Link from "next/link";
import type { PageBlock } from "@/lib/page-blocks";

export default function PageBlocks({ blocks }: { blocks: PageBlock[] }) {
  return (
    <div className="page-blocks section-wrap">
      {blocks.filter((block) => block.enabled).map((block) => {
        if (block.type === "heading") {
          return <h2 className="page-block-heading" key={block.id}>{block.text}</h2>;
        }
        if (block.type === "article") {
          return (
            <section className="page-block-article" key={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <p>{block.text}</p>
            </section>
          );
        }
        if (block.type === "image") {
          return (
            <figure className="page-block-image" key={block.id}>
              <div>{block.imageUrl && <Image src={block.imageUrl} alt={block.alt} fill sizes="(max-width: 760px) 100vw, 75vw" />}</div>
              {block.caption && <figcaption>{block.caption}</figcaption>}
            </figure>
          );
        }
        if (block.type === "split") {
          return (
            <section className={`page-block-split image-${block.imageSide}`} key={block.id}>
              <div className="page-block-split-image">
                {block.imageUrl && <Image src={block.imageUrl} alt={block.alt} fill sizes="(max-width: 760px) 100vw, 45vw" />}
              </div>
              <div className="page-block-split-copy">
                {block.title && <h2>{block.title}</h2>}
                <p>{block.text}</p>
              </div>
            </section>
          );
        }
        if (block.type === "quote") {
          return (
            <figure className="page-block-quote" key={block.id}>
              <blockquote>{block.text}</blockquote>
              {block.attribution && <figcaption>{block.attribution}</figcaption>}
            </figure>
          );
        }
        return (
          <div className="page-block-link" key={block.id}>
            {block.url.startsWith("/") ? (
              <Link href={block.url}>{block.label}<span aria-hidden="true">↗</span></Link>
            ) : (
              <a href={block.url} target="_blank" rel="noreferrer">{block.label}<span aria-hidden="true">↗</span></a>
            )}
          </div>
        );
      })}
    </div>
  );
}
