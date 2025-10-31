import { Row, Col, Divider } from 'antd';
import React from 'react';
import '../DataForgeHomePage.less';

export const FooterWithFeedback = (user): JSX.Element => {
    const copyRight = `© ${new Date().getFullYear()} Unitedhealth Group`;

    return (
        <Row style={{ padding: '10px 0 10px 48px', fontFamily: "Enterprise Sans VF" }}>
            <Divider style={{ margin: '0 0 12px 0' }} />
            <Col
                style={{ color: 'rgba(96, 111, 130, 1)', fontSize: '14px', margin: '0px', fontWeight: 'bold' }}
                span={21}
            >
               {copyRight}
            </Col>
        </Row>
    );
};
