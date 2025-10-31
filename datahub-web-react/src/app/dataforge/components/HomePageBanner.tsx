import React from 'react';
import { Row, Col, Button } from 'antd';
import landingPageBanner from '../../../images/HCP_Banner.png';
import { BANNER_HEADING, BANNER_TEXT } from '../../../conf/DataforgeConfig';

export const HomePageBanner = (): JSX.Element => {
    return (
        <div
            className="ForgeBanner"
            style={{
                backgroundImage: `url(${landingPageBanner})`,
                backgroundSize: '100%',
                width: '100%',
                height: '357px',
            }}
        >
            <Row>
                <Col span={12}>
                    <h1>{BANNER_HEADING}</h1>
                    <text>{BANNER_TEXT}</text>
                </Col>
                <Col span={12} />
            </Row>
            <Row gutter={[16, 16]}>
                <Col span={12} />
                <Col span={12}>
                    <Button type="default" href="https://hcp.uhg.com/data" size="large" target="_blank">
                        Learn more
                    </Button>
                </Col>
            </Row>
        </div>
    );
};
