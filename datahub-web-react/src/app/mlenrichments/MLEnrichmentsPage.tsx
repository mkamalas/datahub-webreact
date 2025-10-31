import { Tabs } from 'antd';
import './MLEnrichmentsPage.less';
import React, { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import {PredictionsTab} from "./PredictionsTab";
import { MlModelTable } from './components/MlModelTable';

export const MLEnrichmentsPage = (): JSX.Element => {

    const { tab } = useParams<{ tab: string }>();
    const [activeTabKey, setActiveTabKey] = useState(tab || 'predictions');

    // Update activeKey when the route changes
    const location = useLocation();
    useEffect(() => {
        const path = location.pathname?.replace('/data-forge/mlenrichments/', '');
        setActiveTabKey(path ?? 'predictions');
    }, [location.pathname]);

    const onTabChange = (activeKey) => {
        setActiveTabKey(activeKey);
    };

    return (
        <div className="ml-enrichments-home-page">
            <h1>ML Enrichments</h1>
            <Tabs className="my-data-tabs" type="card" activeKey={activeTabKey} onChange={onTabChange}>
                <Tabs.TabPane
                    tab="Predictions"
                    key="predictions"
                >
                    <PredictionsTab />
                </Tabs.TabPane>
                <Tabs.TabPane
                    tab="Models"
                    key="models"
                >
                    <MlModelTable/>
                </Tabs.TabPane>
            </Tabs>
        </div>
    );
};
