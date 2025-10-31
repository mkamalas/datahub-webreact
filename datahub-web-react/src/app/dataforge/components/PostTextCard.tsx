import React from 'react';
import { Typography } from 'antd';
import styled from 'styled-components/macro';
import { Post } from '../../../types.generated';

const TextContainer = styled.div`
    display: flex;
    padding-left: 24px;
    padding-right: 24px;
    padding-top: 20px;
    padding-bottom: 10px;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 3px;
    align-self: stretch;
`;

const TitleContainer = styled.div`
    padding-bottom: 1px;
`;

const Title = styled(Typography.Text)`
    font-family: 'Enterprise Sans VF';
    font-style: normal;
    font-weight: 700;
    font-size: 14px;
    line-height: 16px;
    padding-bottom: 10px;
    color: #0b181e;
`;

const AnnouncementText = styled(Typography.Paragraph)`
    font-family: 'Enterprise Sans VF';
    font-style: normal;
    font-weight: 430;
    font-size: 14px;
    line-height: 24px;
    color: rgba(0, 0, 0, 0.85);
    margin-bottom: 0px !important;
    a {
        font-weight: 600;
    }
`;

type Props = {
    textPost: Post;
};

export const PostTextCard = ({ textPost }: Props) => {
    return (
        <TextContainer>
            <TitleContainer>
                <Title>{textPost?.content?.title}</Title>
            </TitleContainer>
            <AnnouncementText>
                <p dangerouslySetInnerHTML={{ __html: textPost?.content?.description || '' }} />
            </AnnouncementText>
        </TextContainer>
    );
};
