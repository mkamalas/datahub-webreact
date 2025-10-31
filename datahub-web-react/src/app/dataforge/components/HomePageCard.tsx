import React from 'react';
import { Button, Card, Typography, Col, Row } from 'antd';
import { useHistory } from 'react-router';
import { PRODUCER_CARDS, CONSUMER_CARDS } from '../../../conf/DataforgeConfig';

export const HomePageCard = ({ producerFlag }: { producerFlag: boolean }): JSX.Element => {
    let CARDS = [...PRODUCER_CARDS];
    if (!producerFlag) {
        CARDS = [...CONSUMER_CARDS];
    }
    const history = useHistory();
    const handleClick = (url, target) => {
        if (target) window.open(url);
        else history.push(url);
    };
    return (
        <div className="ForgeCards">
            <Row gutter={[24, 24]}>
                {CARDS.map(({ title, description, btnTitle, btnLink, target }) => (
                    <Col flex={2} key={title}>
                        <Card>
                            <Card.Meta
                                title={title}
                                description={
                                    <Typography.Paragraph
                                        ellipsis={{
                                            rows: 10,
                                            tooltip: <>{description}</>,
                                        }}
                                    >
                                        {description}
                                    </Typography.Paragraph>
                                }
                            />
                            <Button type="primary" onClick={() => handleClick(btnLink, target)}>
                                {btnTitle}
                            </Button>
                        </Card>
                    </Col>
                ))}
            </Row>
        </div>
    );
};
