import React, { useEffect, useState } from 'react';
import { Button } from 'antd';
import { useHistory, useLocation } from 'react-router';
import styled from 'styled-components';
import { FileDoneOutlined, FileProtectOutlined } from '@ant-design/icons';
import { useEntityData } from '../../../EntityContext';
import { TestResults } from './TestResults';
import { Assertions } from './Assertions';
import TabToolbar from '../../../components/styled/TabToolbar';
import { useGetValidationsTab } from './useGetValidationsTab';
import { ANTD_GRAY } from '../../../constants';
import { Metrics } from './Metrics';
import { DataQuality } from '../../../../../../types.generated';

const TabTitle = styled.span`
    margin-left: 4px;
`;

const TabButton = styled(Button)<{ selected: boolean }>`
    background-color: ${(props) => (props.selected && ANTD_GRAY[3]) || 'none'};
    margin-left: 4px;
`;

enum TabPaths {
    ASSERTIONS = 'Assertions',
    TESTS = 'Tests',
    METRICS = 'Metrics',
}

/**
 * Component used for rendering the Entity Validations Tab.
 */
export const QualityTab = () => {
    const { entityData, loading } = useEntityData();
    const history = useHistory();
    const { pathname } = useLocation();
    const { selectedTab, basePath } = useGetValidationsTab(pathname, Object.values(TabPaths));
    const [totalAssertions, setTotalAssertions] = useState(0);
    const [passingTests, setPassingTests] = useState([]);
    const [maybeFailingTests, setMaybeFailingTests] = useState([]);
    const [dataQuality, setDataQuality] = useState({});
    const [qualityMetrics, setQualityMetrics] = useState(0);

    // select a default tab based on whichever has data with the order being assetions, tests, metrics tab
    let defaultTab = '';
    useEffect(() => {
        setTotalAssertions((entityData as any)?.assertions?.total || 0);
        setPassingTests((entityData as any)?.testResults?.passing || []);
        setMaybeFailingTests((entityData as any)?.testResults?.failing || []);
        const quality = (entityData as any)?.dataQuality || [];
        setDataQuality(quality);
        setQualityMetrics(Object.keys(quality)?.length || 0);

        if (totalAssertions !== 0) {
            defaultTab = TabPaths.ASSERTIONS;
        } else if (maybeFailingTests.length + passingTests.length !== 0) {
            defaultTab = TabPaths.TESTS;
        } else if (qualityMetrics > 0) {
            defaultTab = TabPaths.METRICS;
        }
        // If no tab was selected, select a default tab.
        if (!selectedTab) {
            // Route to the default tab.
            history.replace(`${basePath}/${defaultTab}`);
        }
    }, [selectedTab, basePath, history, entityData, loading]);

    /**
     * The top-level Toolbar tabs to display.
     */
    const tabs = [
        {
            title: (
                <>
                    <FileProtectOutlined />
                    <TabTitle>Assertions ({totalAssertions})</TabTitle>
                </>
            ),
            path: TabPaths.ASSERTIONS,
            disabled: totalAssertions === 0,
            content: <Assertions />,
        },
        {
            title: (
                <>
                    <FileDoneOutlined />
                    <TabTitle>Tests ({maybeFailingTests.length + passingTests.length})</TabTitle>
                </>
            ),
            path: TabPaths.TESTS,
            disabled: maybeFailingTests.length + passingTests.length === 0,
            content: <TestResults passing={passingTests} failing={maybeFailingTests} />,
        },
        {
            title: (
                <>
                    <FileDoneOutlined />
                    <TabTitle>Metrics </TabTitle>
                </>
            ),
            path: TabPaths.METRICS,
            disabled: qualityMetrics === 0,
            content: <Metrics metrics={dataQuality} />,
        },
    ];

    return (
        <>
            <TabToolbar>
                <div>
                    {tabs.map((tab) => (
                        <TabButton
                            type="text"
                            disabled={tab.disabled}
                            selected={selectedTab === tab.path}
                            onClick={() => history.replace(`${basePath}/${tab.path}`)}
                        >
                            {tab.title}
                        </TabButton>
                    ))}
                </div>
            </TabToolbar>
            {tabs.filter((tab) => tab.path === selectedTab).map((tab) => tab.content)}
        </>
    );
};
