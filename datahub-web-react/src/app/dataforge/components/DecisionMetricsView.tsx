import React from 'react';
import { Collapse, Col, Row, Statistic, Divider } from 'antd';
import '../../../DataForge.less';

const { Panel } = Collapse;

export type DecisionMetrics = {
    totalRequests?: number;
    datasets?: number;
    approvals?: number;
    denials?: number;
};

export const DecisionMetricsView = ({ totalRequests, datasets, approvals, denials }: DecisionMetrics) => {
    return (
        <div className="decisionMetrics" style={{ padding: 'inherit' }}>
            <Collapse bordered={false} defaultActiveKey={['2']}>
                <Panel header="Decision metrics" key="1">
                    <Row gutter={8}>
                        <Col span={3}>
                            <Statistic title="Total requests" value={totalRequests} valueStyle={{ fontSize: '38px' }} />
                        </Col>
                        <Col>
                            <Divider type="vertical" style={{ height: '100%', border: '0.03rem solid black' }} />
                        </Col>
                        <Col span={2}>
                            <Statistic title="Datasets" value={datasets} />
                        </Col>
                        <Col span={2}>
                            <Statistic title="Approvals" value={approvals} />
                        </Col>
                        <Col span={2}>
                            <Statistic title="Denials" value={denials} />
                        </Col>
                    </Row>
                </Panel>
            </Collapse>
        </div>
    );
};
