import removeMd from '@tommoor/remove-markdown';
import React from 'react';
import styled from 'styled-components/macro';

const RemoveMarkdownContainer = styled.div<{ shouldWrap: boolean }>`
    display: block;
    overflow-wrap: break-word;
    white-space: wrap;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
`;

export type Props = {
    children: string | undefined | null;
    readMore?: JSX.Element;
    suffix?: JSX.Element;
    limit?: number;
    shouldWrap?: boolean;
    customRender?: (text: string) => JSX.Element;
};

export const removeMarkdown = (text: string) => {
    // Preprocess: Replace escaped underscores (\_) with a placeholder
    const placeholder = '##ESCAPEDUNDERSCOREPLACEHOLDER##';
    const preprocessedText = text.replace(/\\_/g, placeholder);

    // Pass the preprocessed text to removeMd
    const processedText = removeMd(preprocessedText, {
        stripListLeaders: true,
        gfm: true,
        useImgAltText: true,
    });

    // Postprocess: Replace the placeholder back with underscores
    return processedText
        .replace(new RegExp(placeholder, 'g'), '_') // Replace placeholder with underscores
        .replace(/\n*\n/g, ' • ') // Replace linebreaks with •
        .replace(/^•/, ''); // Remove the first • if it exists
};

export default function NoMarkdownViewer({ children, customRender, readMore, suffix, limit, shouldWrap }: Props) {
    let plainText = removeMarkdown(children || '');

    if (limit) {
        let abridgedPlainText = plainText.substring(0, limit);
        if (abridgedPlainText.length < plainText.length) {
            abridgedPlainText = `${abridgedPlainText}...`;
        }
        plainText = abridgedPlainText;
    }

    const showReadMore = plainText.length >= (limit || 0);

    return (
        <RemoveMarkdownContainer shouldWrap={!!shouldWrap}>
            {customRender ? customRender(plainText) : plainText}
            {showReadMore && <>{readMore}</>} {suffix}
        </RemoveMarkdownContainer>
    );
}
