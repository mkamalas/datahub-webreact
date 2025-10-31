import React, { useEffect, useMemo, useState } from 'react';
import { Layout, message } from 'antd';
import { useGetAuthenticatedUser } from '../useGetAuthenticatedUser';
import '../../DataForge.less';
import { Message } from '../shared/Message';
import { HcpDomainList } from './components/HcpDomainList';
import { HomePagePosts } from './components/HomePagePosts';
import { HomePageSearchbox } from './components/HomePageSearchbox';
import { FooterWithFeedback } from './components/FooterWithFeedback';
import { FeaturesCard } from './components/FeaturesCard';
import './DataForgeHomePage.less';

export const DataForgeHomePage = (): JSX.Element => {
    const user = useGetAuthenticatedUser();

    return (
        <>

            <Layout.Content
                className="data-forge-home"
                style={{
                    background: '#FAFAFA',
                    margin: '0',
                    padding: '0',
                }}
            >
                <HomePageSearchbox />
                <HomePagePosts />
                <FeaturesCard />
                <HcpDomainList />
                <div style={{backgroundColor: 'rgb(234, 239, 245)'}}>
                    <FooterWithFeedback user={user}/>
                </div>
            </Layout.Content>
        </>
    );
};
