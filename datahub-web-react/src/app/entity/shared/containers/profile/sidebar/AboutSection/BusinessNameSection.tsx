import styled from 'styled-components/macro';
import { MarkdownView } from '../../../../components/legacy/MarkdownViewer';

const ContentWrapper = styled.div`
    margin-bottom: 8px;
    font-size: 14px;
    ${MarkdownView} {
        font-size: 14px;
    }
`;

interface Props {
    businessName: string;
}

export default function BusinessNameSection({ businessName }: Props) {
    return (
        <ContentWrapper>
            {businessName}
        </ContentWrapper>
    );
}