import React from 'react';
import styled from 'styled-components/macro';
import { Row } from 'antd';
import { useListPostsQuery } from '../../../graphql/post.generated';
import { Post, PostContentType } from '../../../types.generated';
import { PostTextCard } from './PostTextCard';

const TextPostsContainer = styled.div`
    border-radius: 8px;
    border: 1px solid var(--neutral-45-main-border, #E6E6E6);
    background: var(--light-white-100, #FFF);
    box-sizing: border-box;
    min-width: 1280px;
`;

export const HomePagePosts = () => {
    const { data: postsData } = useListPostsQuery({
        variables: {
            input: {
                start: 0,
                count: 10,
            },
        },
    });

    const textPosts =
        postsData?.listPosts?.posts?.filter((post) => post?.content?.contentType === PostContentType.Text) || [];
    const hasPosts = textPosts.length > 0;
    return hasPosts ? (
        <Row justify="center">
                <Row gutter={16} justify="center" style={{ width: '100%', minWidth: '1280px', height: '100%' }}>
                    <span className="homePageTitle">Announcements</span>
                </Row>
                <Row gutter={16} justify="center" style={{ width: '100%', minWidth: '1280px', height: '100%', padding: '0px' }}>
                    <TextPostsContainer>
                        {textPosts.map((post) => (
                            <PostTextCard textPost={post as Post} />
                        ))}
                    </TextPostsContainer>
                </Row>
        </Row>
    ) : (
        <></>
    );
};
